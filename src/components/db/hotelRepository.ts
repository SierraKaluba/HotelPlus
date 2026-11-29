import { User, onAuthStateChanged, sendPasswordResetEmail, updatePassword, updateProfile } from "firebase/auth";
import { get, onValue, push, ref, remove, serverTimestamp, set, update } from "firebase/database";

import { auth, database } from "./realtimedatabase";

export type RoomType = "Suite Deluxe" | "Suite Premium" | "Suite Penthouse";
export type ReservationStatus = "pending" | "confirmed" | "cancelled" | "checked-in" | "checked-out";
export type AccountType = "client" | "hotelier";

export type ReservationInput = {
  room: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  rooms: number;
  specialRequest?: string;
  hotelId?: string;
  roomId?: string;
  totalPrice?: number;
};
export type Reservation = ReservationInput & {
  id: string;
  status: ReservationStatus;
  createdAt: number | object;
  hotelId?: string;
  clientId?: string;
  clientName?: string;
  clientEmail?: string;
};
export type MemberProfile = {
  accountType: AccountType;
  displayName: string;
  membershipLevel: string;
  reservePoints: number;
  hotelName?: string;
  updatedAt: number | object;
};
export type HotelProfile = {
  name: string;
  description: string;
  address: string;
  city: string;
  country: string;
  phone: string;
  email: string;
  amenities: string[];
  stars?: number;
  imageUrls?: string[];
  updatedAt: number | object;
};
export type HotelRoom = {
  id: string;
  name: string;
  description: string;
  capacity: number;
  quantity: number;
  pricePerNight: number;
  active: boolean;
  updatedAt: number | object;
};
export type HotelSummary = HotelProfile & { id: string };

let initialAuthState: Promise<User | null> | undefined;
function waitForInitialAuthState(): Promise<User | null> {
  if (!initialAuthState) initialAuthState = new Promise((resolve) => {
    let unsubscribe: (() => void) | undefined;
    unsubscribe = onAuthStateChanged(auth, (user) => { unsubscribe?.(); resolve(user); });
  });
  return initialAuthState;
}
async function currentUser(): Promise<User> {
  await waitForInitialAuthState();
  if (auth.currentUser) return auth.currentUser;
  throw new Error("Connectez-vous pour accéder à vos données.");
}
function userPath(userId: string) { return `users/${userId}`; }
async function requireHotelier(): Promise<User> {
  const user = await currentUser();
  const snapshot = await get(ref(database, `${userPath(user.uid)}/profile`));
  const profile = snapshot.val() as MemberProfile | null;
  if (profile?.accountType !== "hotelier") throw new Error("Cette action est réservée aux hôteliers.");
  return user;
}
export async function getHotelId(): Promise<string> {
  const user = await requireHotelier();
  return user.uid;
}

export async function createReservation(input: ReservationInput): Promise<Reservation> {
  const user = await currentUser();
  if (!input.checkIn || !input.checkOut || input.checkOut <= input.checkIn || input.guests < 1 || input.rooms < 1) throw new Error("Vérifiez les dates et le nombre de voyageurs.");
  const hotelId = input.hotelId || "sierra-reserve";
  const reservationRef = push(ref(database, `${userPath(user.uid)}/reservations`));
  if (!reservationRef.key) throw new Error("Impossible de créer la réservation.");
  const reservation: Reservation = { ...input, id: reservationRef.key, status: "pending", createdAt: serverTimestamp(), hotelId, clientId: user.uid, clientName: user.displayName || "Voyageur", clientEmail: user.email || "" };
  const inboxRef = push(ref(database, `hotelRequests/${hotelId}`));
  const inboxReservation = { ...reservation, id: inboxRef.key! };
  await Promise.all([set(reservationRef, reservation), set(inboxRef, inboxReservation)]);
  return reservation;
}

export async function cancelReservation(reservation: Reservation): Promise<void> {
  if (reservation.status === "checked-in" || reservation.status === "checked-out") throw new Error("Cette réservation ne peut plus être annulée.");
  await updateReservationStatus(reservation, "cancelled");
}

export async function saveProfile(profile: Omit<MemberProfile, "updatedAt">): Promise<void> {
  const user = await currentUser();
  await update(ref(database, `${userPath(user.uid)}/profile`), { ...profile, updatedAt: serverTimestamp() });
  if (profile.accountType === "hotelier") {
    await set(ref(database, `hotels/${user.uid}/profile`), {
      name: profile.hotelName || "", description: "", address: "", city: "", country: "", phone: "", email: user.email || "", amenities: [], updatedAt: serverTimestamp(),
    });
  }
}
export async function updateMemberProfile(changes: Partial<Pick<MemberProfile, "displayName">>): Promise<void> {
  const user = await currentUser(); const displayName = changes.displayName?.trim();
  if (displayName !== undefined && !displayName) throw new Error("Le nom ne peut pas être vide.");
  await update(ref(database, `${userPath(user.uid)}/profile`), { ...(displayName !== undefined ? { displayName } : {}), updatedAt: serverTimestamp() });
  if (displayName) await updateProfile(user, { displayName });
}

export async function requestPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function changeAccountPassword(password: string): Promise<void> {
  const user = await currentUser();
  if (password.length < 6) throw new Error("Le mot de passe doit contenir au moins 6 caractères.");
  await updatePassword(user, password);
}

export type Review = { id: string; hotelId: string; clientId: string; clientName: string; rating: number; comment: string; createdAt: number | object; response?: string };
export async function createReview(hotelId: string, rating: number, comment: string): Promise<void> {
  const user = await currentUser();
  if (rating < 1 || rating > 5 || !comment.trim()) throw new Error("Choisissez une note et écrivez un commentaire.");
  const reviewRef = push(ref(database, `hotels/${hotelId}/reviews`));
  const review: Review = { id: reviewRef.key!, hotelId, clientId: user.uid, clientName: user.displayName || "Voyageur", rating, comment: comment.trim(), createdAt: serverTimestamp() };
  await Promise.all([set(reviewRef, review), set(ref(database, `${userPath(user.uid)}/reviews/${reviewRef.key}`), review)]);
}
export function subscribeToHotelReviews(hotelId: string, onReviews: (reviews: Review[]) => void) {
  return onValue(ref(database, `hotels/${hotelId}/reviews`), (snapshot) => {
    const values = snapshot.val() as Record<string, Omit<Review, "id">> | null;
    onReviews(values ? Object.entries(values).map(([id, value]) => ({ ...value, id })) : []);
  });
}
export async function updateReservationStatus(reservation: Reservation, status: ReservationStatus): Promise<void> {
  const user = await currentUser();
  if (!reservation.clientId || reservation.clientId !== user.uid) throw new Error("Cette réservation ne vous appartient pas.");
  await Promise.all([
    update(ref(database, `${userPath(user.uid)}/reservations/${reservation.id}`), { status, updatedAt: serverTimestamp() }),
    reservation.hotelId ? update(ref(database, `hotelRequests/${reservation.hotelId}/${reservation.id}`), { status, updatedAt: serverTimestamp() }) : Promise.resolve(),
  ]);
}
export async function recordPayment(reservation: Reservation): Promise<void> {
  const user = await currentUser();
  const paymentRef = push(ref(database, `${userPath(user.uid)}/payments`));
  const payment = { id: paymentRef.key, reservationId: reservation.id, hotelId: reservation.hotelId, amount: reservation.totalPrice || 0, currency: "EUR", status: "pending_provider", createdAt: serverTimestamp() };
  await set(paymentRef, payment);
}
export function subscribeToPayments(onPayments: (payments: { id: string; reservationId: string; amount: number; currency: string; status: string }[]) => void) {
  let stop = () => {}; let cancelled = false;
  void currentUser().then((user) => { if (!cancelled) stop = onValue(ref(database, `${userPath(user.uid)}/payments`), (snapshot) => {
    const values = snapshot.val() as Record<string, { reservationId: string; amount: number; currency: string; status: string }> | null;
    onPayments(values ? Object.entries(values).map(([id, value]) => ({ ...value, id })) : []);
  }); });
  return () => { cancelled = true; stop(); };
}

export async function updateMemberPreferences(preferences: Record<string, boolean>): Promise<void> {
  const user = await currentUser();
  await update(ref(database, `${userPath(user.uid)}/preferences`), preferences);
}
export async function saveHotelProfile(input: Omit<HotelProfile, "updatedAt">): Promise<void> {
  const user = await requireHotelier();
  if (!input.name.trim()) throw new Error("Le nom de l’établissement est obligatoire.");
  await Promise.all([
    update(ref(database, `hotels/${user.uid}/profile`), { ...input, name: input.name.trim(), updatedAt: serverTimestamp() }),
    update(ref(database, `publicHotels/${user.uid}/profile`), { ...input, name: input.name.trim(), updatedAt: serverTimestamp() }),
    update(ref(database, `${userPath(user.uid)}/profile`), { hotelName: input.name.trim(), updatedAt: serverTimestamp() }),
  ]);
}
export async function saveHotelRoom(input: Omit<HotelRoom, "id" | "updatedAt">, roomId?: string): Promise<void> {
  const user = await requireHotelier();
  if (!input.name.trim() || !Number.isFinite(input.pricePerNight) || input.pricePerNight < 0 || input.capacity < 1 || input.quantity < 1) throw new Error("Vérifiez le nom, le prix, la capacité et le nombre de chambres.");
  const roomRef = roomId ? ref(database, `hotels/${user.uid}/rooms/${roomId}`) : push(ref(database, `hotels/${user.uid}/rooms`));
  if (!roomRef.key) throw new Error("Impossible d’enregistrer cette chambre.");
  const room = { ...input, name: input.name.trim(), updatedAt: serverTimestamp() };
  await Promise.all([
    update(roomRef, room),
    update(ref(database, `publicHotels/${user.uid}/rooms/${roomRef.key}`), room),
  ]);
}
export async function deleteHotelRoom(roomId: string): Promise<void> {
  const user = await requireHotelier();
  await Promise.all([
    remove(ref(database, `hotels/${user.uid}/rooms/${roomId}`)),
    remove(ref(database, `publicHotels/${user.uid}/rooms/${roomId}`)),
  ]);
}
export async function setReservationStatus(reservationId: string, status: Exclude<ReservationStatus, "pending">): Promise<void> {
  const user = await requireHotelier();
  const snapshot = await get(ref(database, `hotelRequests/${user.uid}/${reservationId}`));
  const reservation = snapshot.val() as Reservation | null;
  if (!reservation) throw new Error("Cette demande n’existe plus.");
  await Promise.all([
    update(ref(database, `hotelRequests/${user.uid}/${reservationId}`), { status, updatedAt: serverTimestamp() }),
    reservation.clientId ? update(ref(database, `${userPath(reservation.clientId)}/reservations/${reservationId}`), { status, updatedAt: serverTimestamp() }) : Promise.resolve(),
  ]);
}

export function subscribeToMemberProfile(onProfile: (profile: MemberProfile) => void, onError?: (error: Error) => void) {
  let unsubscribe = () => {}; let isCancelled = false;
  void currentUser().then((user) => { if (isCancelled) return; unsubscribe = onValue(ref(database, `${userPath(user.uid)}/profile`), (snapshot) => {
    const stored = snapshot.val() as Partial<MemberProfile> | null;
    onProfile({ displayName: stored?.displayName || user.displayName || "Membre Sierra Reserve", accountType: stored?.accountType === "hotelier" ? "hotelier" : "client", membershipLevel: stored?.membershipLevel || "MEMBRE", reservePoints: typeof stored?.reservePoints === "number" ? stored.reservePoints : 0, hotelName: stored?.hotelName, updatedAt: stored?.updatedAt ?? 0 });
  }, onError); }).catch((error: Error) => onError?.(error));
  return () => { isCancelled = true; unsubscribe(); };
}
export function subscribeToReservations(onReservations: (reservations: Reservation[]) => void, onError?: (error: Error) => void) {
  let unsubscribe = () => {}; let cancelled = false;
  void currentUser().then((user) => { if (!cancelled) unsubscribe = onValue(ref(database, `${userPath(user.uid)}/reservations`), (snapshot) => {
    const values = snapshot.val() as Record<string, Reservation> | null;
    onReservations(values ? Object.values(values).sort((a, b) => Number(b.createdAt) - Number(a.createdAt)) : []);
  }, onError); }).catch((error: Error) => onError?.(error));
  return () => { cancelled = true; unsubscribe(); };
}
export function subscribeToHotelProfile(hotelId: string, onProfile: (profile: HotelProfile | null) => void, onError?: (error: Error) => void) {
  return onValue(ref(database, `hotels/${hotelId}/profile`), (snapshot) => onProfile(snapshot.val() as HotelProfile | null), onError);
}
export function subscribeToHotelRooms(hotelId: string, onRooms: (rooms: HotelRoom[]) => void, onError?: (error: Error) => void) {
  return onValue(ref(database, `hotels/${hotelId}/rooms`), (snapshot) => {
    const values = snapshot.val() as Record<string, Omit<HotelRoom, "id">> | null;
    onRooms(values ? Object.entries(values).map(([id, room]) => ({ ...room, id })) : []);
  }, onError);
}
export function subscribeToHotelReservations(onReservations: (reservations: Reservation[]) => void, onError?: (error: Error) => void) {
  let unsubscribe = () => {}; let cancelled = false;
  void getHotelId().then((hotelId) => { if (!cancelled) unsubscribe = onValue(ref(database, `hotelRequests/${hotelId}`), (snapshot) => {
    const values = snapshot.val() as Record<string, Reservation> | null;
    onReservations(values ? Object.values(values).sort((a, b) => Number(b.createdAt) - Number(a.createdAt)) : []);
  }, onError); }).catch((error: Error) => onError?.(error));
  return () => { cancelled = true; unsubscribe(); };
}
export function subscribeToPublicHotels(onHotels: (hotels: HotelSummary[]) => void, onError?: (error: Error) => void) {
  return onValue(ref(database, "hotels"), (snapshot) => {
    const values = snapshot.val() as Record<string, { profile?: HotelProfile }> | null;
    onHotels(values ? Object.entries(values).filter(([, value]) => value.profile?.name).map(([id, value]) => ({ id, ...value.profile! })) : []);
  }, onError);
}

export async function deleteHotel(): Promise<void> {
  const user = await requireHotelier();
  await Promise.all([
    remove(ref(database, `hotels/${user.uid}`)),
    remove(ref(database, `publicHotels/${user.uid}`)),
  ]);
}
export async function setHotelReservationStatus(reservation: Reservation, status: ReservationStatus): Promise<void> {
  if (status === "pending") throw new Error("Statut invalide.");
  const user = await requireHotelier();
  const statusUpdate = { status, updatedAt: serverTimestamp() };
  await Promise.all([
    update(ref(database, `hotelRequests/${user.uid}/${reservation.id}`), statusUpdate),
    reservation.clientId ? update(ref(database, `${userPath(reservation.clientId)}/reservations/${reservation.id}`), statusUpdate) : Promise.resolve(),
  ]);
}
