# IUSJC Incidents

Application mobile de gestion et de suivi des incidents d'une résidence universitaire.
Un étudiant signale une panne, un responsable l'affecte à un technicien, le technicien la traite, et chacun suit l'avancement.

## Stack

| Élément | Choix |
|---|---|
| Application mobile | React Native avec Expo (TypeScript) |
| Backend | Odoo Community 19.0, addon `iusjc_incidents`, module Maintenance surchargé |
| Base de données | PostgreSQL 16 |
| Environnement backend | Docker Compose |

**Profils :** Étudiant, Technicien, Responsable, Administrateur.

## Versions de l'équipe

| Outil | Version |
|---|---|
| Odoo | 19.0 |
| PostgreSQL | 16 |
| Node.js | 24.21.0 |
| Expo SDK | 58 |
| React Native | 0.88.2 |

Chacun vérifie ses versions avant de commencer : `node --version`, `docker --version`, `git --version`.

## Conventions de l'équipe

Page de référence : https://claude.ai/artifact/Gt3BaB2pfwYRvV3E99BfLT

Règles principales :
- code en anglais, textes affichés en français ;
- les réponses de l'API passent par `ok()` / `fail()`, jamais par du JSON écrit à la main ;
- toute modification de modèle : redémarrer Odoo, puis mettre à niveau l'addon ;
- ne jamais pousser sur `main` : une branche par fonctionnalité, puis Pull Request.

## Structure du dépôt

```
.
├── backend/
│   └── addons/
│       └── iusjc_incidents/
│           ├── models/         # modèles (un fichier par modèle)
│           ├── controllers/    # API pour l'application mobile
│           ├── security/       # groupes, droits d'accès, règles d'enregistrement
│           └── data/           # étapes, comptes de test, données de démonstration
├── mobile/
│   └── iusj_incident/          # application Expo
│       └── src/
│           ├── app/            # routes (Expo Router) : login, student/, technician/, manager/, admin/
│           ├── api/            # client.ts (appels à Odoo), auth.ts
│           ├── components/     # composants partagés
│           ├── constants/      # couleurs, espacements
│           ├── context/        # AuthContext (utilisateur connecté)
│           └── types/          # types TypeScript partagés
├── docker-compose.yml
├── .env.example
└── README.md
```

## Prérequis

- Git
- Docker Desktop (avec WSL 2 sous Windows)
- Node.js 24.21.0
- VS Code conseillé

## Démarrer le backend

1. Copier le modèle de configuration, puis choisir un mot de passe PostgreSQL dans `.env` :
   ```
   copy .env.example .env
   ```
   Dans `.env`, seules les lignes `NOM=valeur` et les commentaires commençant par `#` sont autorisés.

2. Vérifier la configuration, puis lancer :
   ```
   docker compose config
   docker compose up -d
   docker compose ps
   ```
   `iusjc-db` doit être *healthy* et `iusjc-odoo` démarré. Le premier lancement télécharge l'image Odoo (plusieurs minutes).

3. Ouvrir <http://localhost:8069> et créer la base :
   - **Nom de la base :** `iusjc` (le même pour toute l'équipe)
   - **Données de démo :** décochées
   - Noter les mots de passe dans un gestionnaire de mots de passe, jamais dans Git.

4. Activer le **mode développeur** : *Paramètres*, tout en bas. Le menu *Technique* apparaît dans la barre du haut.

5. Installer l'addon : *Applications*, **Mettre à jour la liste des applications**, retirer le filtre « Applications », chercher « Gestion des incidents », **Installer**.

## Comptes de test

Créés par l'addon (`data/test_data.xml`). Mots de passe de développement uniquement : **à retirer avant tout déploiement**.

| Rôle | Identifiant | Mot de passe |
|---|---|---|
| Étudiant | `etudiant@iusjc.test` | `test1234` |
| Technicien | `technicien@iusjc.test` | `test1234` |
| Responsable | `responsable@iusjc.test` | `test1234` |
| Administrateur | le compte créé à l'initialisation de la base | |

## Démarrer l'application mobile

Le backend doit déjà tourner.

1. Installer les dépendances :
   ```
   cd mobile/iusj_incident
   npm install
   ```

2. Créer le fichier `.env` du mobile à partir de `.env.example`, puis y mettre l'adresse de **votre** PC :
   ```
   EXPO_PUBLIC_API_URL=http://VOTRE_IP:8069
   ```
   - Votre IP : `ipconfig`, ligne « Adresse IPv4 » de la carte **Wi-Fi**.
   - Téléphone réel : le téléphone et le PC doivent être sur le **même Wi-Fi**.
   - Émulateur Android : `http://10.0.2.2:8069`.
   - Si le téléphone n'atteint pas le serveur, ouvrir le port dans le pare-feu (PowerShell en administrateur) :
     ```
     New-NetFirewallRule -DisplayName "Odoo 8069" -Direction Inbound -Protocol TCP -LocalPort 8069 -Action Allow
     ```
   - Cette IP peut changer d'un jour à l'autre : la mettre à jour si l'application ne joint plus le serveur.

3. Lancer :
   ```
   npx expo start -c
   ```
   Le `-c` vide le cache : à utiliser après chaque modification du `.env`.

4. Se connecter avec un compte de test. Chaque rôle arrive sur son propre espace.

## Travailler sur l'addon

**Après une modification de code Python** (contrôleur, logique) :
```
docker compose restart odoo
```

**Après une modification d'un modèle, d'un fichier XML ou CSV** : mettre à niveau l'addon.
```
docker compose run --rm odoo odoo -d iusjc -u iusjc_incidents --stop-after-init
docker compose up -d
```
Cette commande marche même quand l'interface web est cassée, et affiche les erreurs dans le terminal.

**Ordre à respecter** : modifier le code, redémarrer ou mettre à niveau, puis seulement ouvrir l'interface.

Si une modification n'a aucun effet, vérifier que le conteneur voit bien le fichier :
```
docker compose exec odoo ls /mnt/extra-addons/iusjc_incidents
```

### Shell Odoo (tester les droits, inspecter les données)
```
docker compose run --rm odoo odoo shell -d iusjc
```
Exemple, voir ce qu'un étudiant voit :
```python
etu = env.ref('iusjc_incidents.user_test_student')
env['maintenance.request'].with_user(etu).search([]).mapped('name')
```
Le shell annule tout à la sortie, sauf si on appelle `env.cr.commit()`.

## API (état actuel)

Toutes les routes répondent au même format :

```json
{ "success": true, "data": {}, "error": null }
```
```json
{ "success": false, "data": null, "error": { "code": "invalid_credentials", "message": "..." } }
```

| Route | Méthode | Description |
|---|---|---|
| `/api/auth/login` | POST | Corps `{"login", "password"}`, renvoie un `token` et l'utilisateur |
| `/api/auth/me` | GET | Utilisateur courant. En-tête `Authorization: Bearer <token>` |

En-tête à ajouter : `X-Odoo-Database: iusjc`.
Une requête sans token valide est refusée par Odoo avec un code **401**, avant d'arriver au code de l'addon. Côté mobile, `src/api/client.ts` traite ce cas et déconnecte l'utilisateur.

## Correspondance diagramme / code

| Diagramme | Code |
|---|---|
| Batiment | `iusjc.building` |
| Etage | `iusjc.floor` |
| Chambre | `iusjc.room` |
| Equipement | extension de `maintenance.equipment` |
| Incident | extension de `maintenance.request` |
| Intervention | `iusjc.intervention` |
| Utilisateur | extension de `res.users` |
| `nom` / `numero` | `name` / `number` |
| rôle de l'utilisateur | `iusjc_role` (le champ `role` appartient à Odoo, ne pas le redéfinir) |
| description d'un incident | `detail` |

## Commandes Docker utiles

| Commande | Effet |
|---|---|
| `docker compose up -d` | Démarre tout |
| `docker compose stop` | Arrête sans rien supprimer |
| `docker compose down` | Supprime les conteneurs, **garde** les données |
| `docker compose down -v` | Supprime aussi les volumes : **la base et les fichiers joints sont effacés** |
| `docker compose logs odoo --tail 50` | Dernières lignes des logs |
| `docker compose exec db psql -U odoo -d iusjc` | Terminal PostgreSQL (adapter `-U` à `POSTGRES_USER`) |

> Les deux volumes vont ensemble : `db-data` (base) et `odoo-data` (fichiers joints, dont les photos d'incidents).

## Règles de collaboration

- Ne jamais pousser directement sur `main` : une branche par fonctionnalité (`feature/dev1-declaration-step1`), puis Pull Request.
- Petites Pull Requests, relues par au moins une autre personne.
- Un écran est **terminé** quand : il respecte la maquette, il est branché à la vraie API, il gère les états chargement / erreur / vide, il utilise les composants partagés, et il a été relu.

## Équipe

| Rôle | Domaine |
|---|---|
| Lead Dev | Socle technique, authentification, notifications, profil |
| Dev 1 | Parcours étudiant : déclarer et suivre un incident |
| Dev 2 | Cycle de vie : affectation, interventions, traitement |
| Dev 3 | Administration et pilotage : structure, équipements, utilisateurs, statistiques |

## Sécurité

- Ne jamais versionner `.env`, les fichiers `.keystore` ou `.jks`, ni aucun mot de passe.
- Le port PostgreSQL n'est volontairement pas publié.
- Les comptes de test et leurs mots de passe sont réservés au développement.

## Points connus à traiter

- Les « opérations effectuées » d'une intervention ne sont pas encore modélisées.
- Le compte étudiant accède à l'interface web d'Odoo : à restreindre avant le déploiement.
- Le nom d'une chambre s'affiche avec son seul numéro : un nom complet (bâtiment, étage, chambre) est prévu.
- Les clés API ont une durée de vie limitée (30 jours) : prévoir le renouvellement du token.
- Un serveur en HTTPS sera nécessaire pour une application publiée sur le Play Store.