# Dev 1 — Parcours étudiant · IUSJC Incidents

Ce document résume le travail réalisé par **Dev 1** sur le parcours étudiant de l’application **IUSJC Incidents** : de la déclaration d’un incident avec photos jusqu’au suivi de son traitement.

- **Branche :** `dev1`
- **Pull Request cible :** `develop`
- **Stack :** Odoo 19 (addon `iusjc_incidents`), PostgreSQL 16, Expo SDK 58 / React Native 0.88 (TypeScript)

---

## 1. Objectif

Permettre à un étudiant de :

1. consulter ses statistiques et ses derniers incidents depuis l’accueil ;
2. déclarer un incident en 3 étapes avec localisation, équipement, catégorie, priorité, description et jusqu’à 5 photos ;
3. recevoir une confirmation d’envoi ;
4. retrouver ses incidents avec des filtres par statut ;
5. consulter le détail d’un incident, ses photos et l’historique de son suivi.

Un étudiant ne voit et ne modifie que **ses propres incidents**.

---

## 2. Travail réalisé — Backend

### 2.1 Modèles

- **`maintenance.request`** (`models/incident.py`) :
  - `category_id` : catégorie de l’équipement ;
  - `priority` : priorité `0` à `3` (Basse, Moyenne, Haute, Urgente) ;
  - `detail` : description de l’incident ;
  - `room_id` : chambre de l’étudiant ;
  - `photo_ids` : relation One2many vers `iusjc.incident.photo` ;
  - `incident_image` : ancien champ image conservé pour compatibilité.
- **`iusjc.incident.photo`** (`models/incident_photo.py`) :
  - `incident_id` : incident lié ;
  - `image` : photo redimensionnée par Odoo (1024 px max) ;
  - `sequence` : ordre d’affichage des photos.
- **Sécurité** :
  - droits d’accès (`ir.model.access.csv`) et règles d’enregistrement (`rules.xml`) pour les photos ;
  - règles de lecture des équipements pour les groupes IUSJC ;
  - un étudiant ne peut lire que les incidents et photos dont il est le créateur ;
  - un technicien ne voit que les photos des incidents qui lui sont affectés.

### 2.2 API REST — `/api/incident`

Toutes les routes exigent les en-têtes `X-Odoo-Database: iusjc` et `Authorization: Bearer <token>`.  
Les réponses passent par `ok()` / `fail()`.

| Méthode | Route | Description |
|---|---|---|
| `GET` | `/api/incident/form` | Données du formulaire : bâtiments → étages → chambres, équipements, catégories, chambre par défaut de l’étudiant. |
| `POST` | `/api/incident` | Crée un incident avec photos encodées en base64 (`images_base64`). |
| `GET` | `/api/incident` | Liste **mes** incidents, avec filtre `status` et pagination `limit` / `offset`. |
| `GET` | `/api/incident/<id>` | Détail d’un de mes incidents + historique `history`. |
| `GET` | `/api/incident/photo/<id>` | Renvoie le binaire de la photo (PNG/JPEG/WebP/GIF), uniquement si l’utilisateur a accès à l’incident. |

### 2.3 Détails de `POST /api/incident`

Corps JSON :

```json
{
  "title": "Ventilateur en panne",
  "detail": "Le ventilateur ne démarre plus.",
  "priority": "2",
  "category_id": 1,
  "equipment_id": 1,
  "images_base64": ["<base64>", "<base64>"]
}
```

Règles :

- `title` obligatoire ;
- `category_id` obligatoire et valide ;
- `priority` parmi `0`, `1`, `2`, `3` ;
- `equipment_id` facultatif ;
- **la chambre (`room_id`) est forcée à celle de l’utilisateur connecté** ;
- `images_base64` : **5 photos maximum**, **5 Mo maximum par photo** ;
- type d’image détecté à partir des octets (PNG, JPEG, WebP, GIF) ;
- création de l’incident et des photos dans un même point de sauvegarde (atomique) ;
- réponse : incident complet sérialisé (référence `INC-xxx`, catégorie, priorité, statut, chambre, équipement, photos, `has_image`, date de création).

### 2.4 Statuts et historique

Statuts exposés : `new`, `assigned`, `in_progress`, `resolved`, `closed`.

`GET /api/incident/<id>` ajoute un tableau `history` reconstruit à partir :

- de l’événement de création de l’incident ;
- des interventions `iusjc.intervention` (affectation, intervention en cours, terminée, résultat `resolved` / `unresolved` / `to_follow_up`) ;
- du statut courant (en attente d’affectation, résolu, clôturé).

---

## 3. Travail réalisé — Mobile

### 3.1 Écrans du parcours étudiant

| Écran | Fichier | Fonctionnalités |
|---|---|---|
| **Accueil** | `src/app/student/index.tsx` | Message d’accueil, chambre/étage de l’étudiant, bouton « Déclarer un incident », compteurs Nouveaux / En cours / Résolus, 3 derniers incidents, « Tout voir », bandeau hors connexion avec réessai. |
| **Déclarer 1/3 — Localisation** | `src/app/student/declare.tsx` | Parcours en 3 étapes avec barre de progression. Étape 1 : bâtiment, étage, chambre, équipement (bouton QR présent mais en attente), sélection depuis `/api/incident/form`. |
| **Déclarer 2/3 — Détails** | `src/app/student/declare.tsx` | Catégorie, priorité, titre de l’incident. |
| **Déclarer 3/3 — Description + photos** | `src/app/student/declare.tsx` | Description, ajout de **5 photos maximum** via une bottom sheet stylisée, suppression de photos, envoi en base64 avec `images_base64`. |
| **Confirmation d’envoi** | `src/app/student/confirmation.tsx` | Message de succès, bouton orange « Suivre mon incident » vers le détail, retour à l’accueil. |
| **Mes incidents** | `src/app/student/incidents.tsx` | Liste de mes incidents, filtres Tous / Nouveau / Affecté / En cours / Résolu, bandeau hors connexion + réessai, navigation vers le détail. |
| **Détail incident** | `src/app/student/incidentDetail.tsx` | En-tête, titre, pastilles statut et priorité, onglets **Infos** / **Suivi**. Infos : localisation, équipement, description, galerie photos. Suivi : timeline des événements. |

### 3.2 Galerie photos du détail

- Une grande image principale et les miniatures des autres photos en dessous.
- **Carrousel géré avec `useState`** (`activePhoto`) : cliquer une miniature ou les flèches gauche/droite remplace la grande image et met à jour le compteur `1/5`.
- Chargement authentifié des photos via `downloadIncidentPhoto()` :
  - téléchargement avec le token Bearer dans `expo-file-system/legacy` ;
  - mise en cache locale dans `cacheDirectory/incident-photos/photo-<id>.jpg` ;
  - affichage depuis le fichier local (fiable sur Android/Expo Go) ;
  - état de chargement, message « Photo indisponible » et bouton « Réessayer » en cas d’échec ;
  - erreurs journalisées dans la console (`[Détail incident]`, `[API]`).

### 3.3 Composants et utilitaires

- `src/components/student/incidentCard.tsx` : carte d’incident réutilisable (titre, référence, statut, priorité, localisation, date relative).
- `src/components/student/selectField.tsx` : champ de sélection stylisé.
- `src/components/student/photoSourceSheet.tsx` : bottom sheet de choix de source photo (appareil photo / galerie).
- `src/theme/colors.ts` : palette de l’application (navy `#1E3A8A`, orange `#F97316`, fond `#F4F5F7`, etc.).
- `src/utils/incidentDisplay.ts` : libellés et styles des statuts / priorités, formatage des dates.
- `src/api/incidents.ts` : types et appels API du parcours étudiant (`fetchMyIncidents`, `fetchIncidentForm`, `createIncident`, `fetchIncident`, `downloadIncidentPhoto`).
- `src/api/client.ts` : gestion centralisée des erreurs (message générique côté utilisateur pour les erreurs réseau / 5xx, message français du backend conservé pour les erreurs de validation 4xx, logs console de l’origine).
- `src/app/student/_layout.tsx` : routes cachées `declare`, `confirmation`, `incidentDetail` sans barre d’onglets.

---

## 4. Lancer et tester

### Backend

```powershell
docker compose up -d
```

Après modification d’un modèle, d’un XML ou d’un CSV :

```powershell
docker compose run --rm odoo odoo -d iusjc -u iusjc_incidents --stop-after-init
docker compose up -d
```

Comptes de test :

| Rôle | Identifiant | Mot de passe |
|---|---|---|
| Étudiant | `etudiant@iusjc.test` | `test1234` |
| Technicien | `technicien@iusjc.test` | `test1234` |
| Responsable | `responsable@iusjc.test` | `test1234` |

### Mobile

```powershell
cd mobile/iusj_incident
npx expo start -c
```

Vérifier dans `mobile/iusj_incident/.env` que `EXPO_PUBLIC_API_URL` pointe vers l’IP du PC (port `8069` ou `8070` selon la configuration Docker locale).

### Scénario de validation

1. Se connecter avec le compte étudiant.
2. Accueil : vérifier les compteurs et les derniers incidents.
3. Déclarer un incident avec tous les champs et 5 photos.
4. Confirmation : cliquer « Suivre mon incident ».
5. Détail : vérifier Infos, la galerie (miniatures, flèches, compteur), puis l’onglet Suivi.
6. Mes incidents : tester chaque filtre de statut et l’ouverture du détail.
7. Sécurité : vérifier qu’un autre étudiant ne peut pas accéder à l’incident ou aux photos.

---

## 5. Limites connues / suites

- **Scanner QR** : le bouton est présent dans l’étape 1 de `declare.tsx`, mais l’écran de scan n’est pas encore implémenté. Il attend que l’administrateur puisse enregistrer un équipement et générer son QR code côté Odoo. Le champ `qr_code` existe déjà sur `maintenance.equipment` (exemple de données de démo : `IUSJC-EQ-V204`).
- **Référence** : format provisoire `INC-xxx` (`INC-001`, `INC-002`, …) en attendant la validation de l’équipe.
- **Sélection de la chambre** : la chambre de l’incident est imposée côté backend à partir de `user.room_id`.
- **Photos** : les incidents créés avant la mise en place de `iusjc.incident.photo` n’ont pas de photos en base.
- **Notifications / Profil** : les écrans `student/notifications.tsx` et `student/profil.tsx` restent des placeholders et ne font pas partie du périmètre Dev 1.
- **CORS** : les routes Odoo ne sont pas encore ouvertes pour une exécution Expo Web ; le parcours est validé sur mobile (Expo Go / Android).