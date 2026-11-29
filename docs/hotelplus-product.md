# HotelPlus — interfaces et modèle fonctionnel

## Routes Expo Router

| Route | Rôle | Fonction |
| --- | --- | --- |
| `/(auth)/register` | Public | Création d’un compte Client ou Hôtelier |
| `/(auth)/login` | Public | Connexion, Google et récupération de mot de passe |
| `/(tabs)/index` | Client / Hôtelier | Accueil client ou tableau de bord hôtelier |
| `/(tabs)/add-funds` | Client | Catalogue, recherche, filtres et création de réservation |
| `/(tabs)/hotel?hotelId=…` | Client | Détail, chambres, services et avis d’un hôtel |
| `/(tabs)/cards` | Client | Séjours actifs/passés, annulation, avis et historique paiement |
| `/(tabs)/transactions` | Client / Hôtelier | Agenda client ou gestion des demandes hôtelières |
| `/(tabs)/cards` | Hôtelier | Fiche et services de l’établissement |
| `/(tabs)/add-funds` | Hôtelier | Gestion des chambres, tarifs, capacités et disponibilités |
| `/(tabs)/profile` | Client / Hôtelier | Profil, préférences, déconnexion |
| `/(tabs)/profile-settings?type=security` | Client | Changement de mot de passe |

## Maquettes textuelles

### Client

```text
┌──────────────────────────────┐
│ HotelPlus       Bonjour, …   │
│ [Ville ou nom d’hôtel     ]  │
│ [Dates] [Voyageurs]          │
│ Filtres: étoiles · prix      │
│ ┌──────────────────────────┐ │
│ │ Hôtel · ★★★★             │ │
│ │ Ville · dès 120 €/nuit    │ │
│ │ Services · Voir →         │ │
│ └──────────────────────────┘ │
│ Accueil  Hôtels  Séjours  Moi│
└──────────────────────────────┘
```

### Hôtelier

```text
┌──────────────────────────────┐
│ Tableau de bord · Mon hôtel  │
│ Réservations | À traiter     │
│ Chambres libres | Occupées   │
│ Occupation | Revenus         │
│ [Compléter la fiche hôtel]   │
│ Activité récente             │
│ Demandes · Accepter / Refuser│
│ Tableau  Hôtel  Chambres     │
└──────────────────────────────┘
```

## Modèle de données

Le projet utilise Firebase Realtime Database. Les chemins ci-dessous matérialisent les tables demandées, avec des clés poussées pour les collections :

```text
users/{uid}/profile
users/{uid}/reservations/{reservationId}
users/{uid}/payments/{paymentId}
users/{uid}/reviews/{reviewId}
hotels/{hotelId}/profile
hotels/{hotelId}/rooms/{roomId}
hotels/{hotelId}/reviews/{reviewId}
hotels/{hotelId}/amenities/{amenityId}       (aujourd’hui tableau profile.amenities)
hotels/{hotelId}/images/{imageId}            (à brancher au stockage)
hotels/{hotelId}/rooms/{roomId}/images/{id}  (à brancher au stockage)
hotelRequests/{hotelId}/{reservationId}
```

| Entité | Champs clés | Relations |
| --- | --- | --- |
| `users` | uid, e-mail Firebase, rôle, nom, photo (à ajouter) | Client possède plusieurs réservations, paiements, avis |
| `hotels` | nom, description, adresse, ville, pays, étoiles, services, photos | Hôtel possède plusieurs chambres et reçoit des avis |
| `rooms` | hôtel, nom, capacité, quantité, prix/nuit, équipements (description), actif | Chambre est référencée par plusieurs réservations |
| `reservations` | client, hôtel, chambre, dates, voyageurs, quantité, total, statut | Une réservation concerne une chambre et crée une notification hôtelier |
| `payments` | réservation, montant, devise, état prestataire, date | Référence une réservation |
| `reviews` | client, hôtel, note 1–5, commentaire, réponse, date | Un client et un hôtel sont référencés |
| `amenities` | nom et description (actuellement tableau de noms de services sur le profil) | Hôtel ou chambre |
| `hotel_images` / `room_images` | URL, ordre, texte alternatif | Hôtel ou chambre; nécessite Firebase Storage |

L’index client `users/{uid}/reservations` et la boîte hôtelier `hotelRequests/{hotelId}` sont des copies de lecture pour limiter les requêtes. Les écritures croisées du client et de l’hôtelier doivent être autorisées par les règles Realtime Database correspondantes.

## API REST logique

Les opérations sont actuellement des services Firebase clients (pas un serveur REST Express). Équivalents de ressources pour une future API sécurisée :

| Verbe | Route proposée | Opération actuelle |
| --- | --- | --- |
| `POST` | `/auth/register`, `/auth/login`, `/auth/password-reset` | Firebase Auth |
| `GET` | `/hotels?city=&stars=&maxPrice=` | `subscribeToPublicHotels` + chambres |
| `GET` | `/hotels/:hotelId` | Profil, chambres et avis temps réel |
| `POST/PATCH/DELETE` | `/hotels`, `/hotels/:id`, `/hotels/:id/rooms/:roomId` | services `saveHotelProfile`, `saveHotelRoom`, suppressions |
| `POST/GET/PATCH` | `/reservations` et `/reservations/:id` | `createReservation`, abonnements, statuts |
| `GET/POST` | `/payments`, `/payments/:id/checkout` | historique local; checkout non activé |
| `POST/GET` | `/hotels/:id/reviews` | `createReview`, abonnement des avis |
| `GET` | `/reports/occupancy`, `/reports/revenue` | agrégats UI provisoires à partir des réservations |

## Limites de la version intégrée

- Les dates sont saisies au format `AAAA-MM-JJ`; la disponibilité affichée utilise la quantité configurée et ne verrouille pas encore les chambres par plage de dates.
- Le prix total est estimatif, calculé dans l’application. Un serveur doit recalculer et valider prix, capacité et conflits avant confirmation.
- Le paiement crée un enregistrement d’attente. Aucun encaissement, validation de paiement ni génération de facture PDF n’est actif sans compte et backend du prestataire de paiement.
- La gestion des photos/profil et les pièces jointes suivent la structure prévue mais nécessitent Firebase Storage et un sélecteur d’images.
- Les rapports mensuels, clients consolidés, réponses/signalements d’avis et statistiques de chambres populaires nécessitent des agrégations backend et des écrans dédiés.
- Les règles `database.rules.json` doivent être complétées et déployées pour les écritures croisées réservation, paiement et avis avant mise en production.
