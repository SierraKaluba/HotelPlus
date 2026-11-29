# Backend Firebase HotelPlus

L’application utilise Firebase Authentication et Realtime Database. Les identifiants `EXPO_PUBLIC_FIREBASE_*` du fichier `.env` servent à configurer le client mobile ; ils ne constituent pas un secret. Les règles de la base protègent l’accès aux données.

## Données

- `users/{uid}/profile` : rôle, nom du membre, hôtel associé.
- `users/{uid}/reservations/{reservationId}` : demandes et statut visibles par le voyageur.
- `hotels/{uid}/profile` : fiche publique, coordonnées et services de l’établissement.
- `hotels/{uid}/rooms/{roomId}` : types de chambres, capacité, quantité, prix et état actif.
- `hotelRequests/{hotelUid}/{reservationId}` : boîte de réception des demandes adressées à un hôtel. Le demandeur connecté peut créer une demande en attente ; seul l’hôtelier ciblé peut la consulter et la traiter.

Les identifiants des hôtels correspondent à l’UID Firebase de leur compte hôtelier. L’application synchronise le statut d’une demande dans la boîte de réception et dans les réservations privées du client.

## Configuration

1. Dans Firebase Authentication, activez **E-mail/Mot de passe**.
2. Dans Realtime Database, publiez le contenu de `database.rules.json`.
3. Inscrivez un compte depuis l’application en choisissant le rôle hôtelier. L’inscription crée la fiche sous `hotels/{uid}/profile`.
4. Complétez la fiche, ajoutez des chambres et rendez-les actives depuis l’onglet hôtelier.
5. Les voyageurs peuvent sélectionner un établissement et ses chambres dans l’onglet réservation. Les demandes sont visibles dans l’onglet réservations du client et l’onglet demandes de l’hôtelier.

Les règles actuelles permettent aux comptes authentifiés de lire les fiches et chambres pour alimenter le catalogue. Elles limitent leur modification à l’UID hôtelier et la lecture des demandes à l’hôtelier destinataire. En production, les demandes doivent aussi être vérifiées côté serveur (par exemple avec une Cloud Function) pour valider les dates et disponibilités et éviter la surréservation ; le client mobile ne peut pas garantir à lui seul ces contraintes.
