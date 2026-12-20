# IUSJC Incidents

Application mobile de gestion et de suivi des incidents d'une résidence universitaire.
Un étudiant signale une panne, un responsable l'affecte à un technicien, le technicien la traite, et chacun suit l'avancement.

## Stack

| Élément | Choix |
|---|---|
| Application mobile | React Native avec Expo (TypeScript) |
| Backend | Odoo Community 19.0 avec un addon personnalisé |
| Base de données | PostgreSQL 16 |
| Environnement backend | Docker Compose |

**Profils utilisateurs :** Étudiant, Technicien, Responsable, Administrateur.

## Structure du dépôt

```
.
├── backend/
│   └── addons/
│       └── iusjc_incidents/   # addon Odoo de l'équipe
├── mobile/                    # application Expo
├── docker-compose.yml
├── .env.example               # modèle de configuration (versionné)
├── .env                       # votre configuration locale (ignoré par Git)
└── README.md
```

## Prérequis

- [Git](https://git-scm.com/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (avec WSL 2 sous Windows)
- [Node.js](https://nodejs.org/) : version LTS (voir la version utilisée par l'équipe : *à compléter*)
- Un éditeur de code (VS Code conseillé)

## Démarrer le backend

1. Copier le modèle de configuration :
   ```
   copy .env.example .env
   ```
   Puis ouvrir `.env` et choisir un mot de passe pour `POSTGRES_PASSWORD`.

   Dans `.env`, seules les lignes `NOM=valeur` et les commentaires commençant par `#` sont autorisés.

2. Vérifier la configuration :
   ```
   docker compose config
   ```

3. Lancer les conteneurs :
   ```
   docker compose up -d
   docker compose ps
   ```
   `iusjc-db` doit être *healthy* et `iusjc-odoo` démarré. Le premier lancement télécharge l'image Odoo (plusieurs minutes).

4. Ouvrir <http://localhost:8069> et créer la base :
   - **Nom de la base :** `iusjc`
   - **Données de démo :** décochées
   - Noter le mot de passe maître et celui du compte administrateur dans un gestionnaire de mots de passe (jamais dans Git).

5. Activer le **mode développeur** : *Paramètres*, tout en bas de la page.

## Installer ou mettre à jour l'addon

L'addon vit dans `backend/addons/iusjc_incidents/`, monté dans le conteneur sur `/mnt/extra-addons`.

- **Première installation :** *Applications*, puis *Mettre à jour la liste des applications*, retirer le filtre « Applications », chercher `iusjc_incidents`, **Installer**.
- **Après une modification du code Python :**
  ```
  docker compose restart odoo
  ```
- **Après une modification d'un modèle** (nouveau champ ou nouveau modèle) : redémarrer Odoo, puis **Mettre à niveau** l'addon dans *Applications*.

## Commandes Docker utiles

| Commande | Effet |
|---|---|
| `docker compose up -d` | Démarre tout |
| `docker compose stop` | Arrête sans rien supprimer |
| `docker compose down` | Supprime les conteneurs, **garde** les données |
| `docker compose down -v` | Supprime aussi les volumes : **la base et les fichiers joints sont effacés** |
| `docker compose logs -f odoo` | Suit les logs d'Odoo |
| `docker compose exec db psql -U odoo -d iusjc` | Ouvre un terminal PostgreSQL (adapter `-U` à la valeur de `POSTGRES_USER`) |

> Les deux volumes vont ensemble : `db-data` (base PostgreSQL) et `odoo-data` (fichiers joints, dont les photos d'incidents). Ne supprimez jamais l'un sans l'autre.

## Démarrer l'application mobile

```
cd mobile
npm install
npx expo start
```

Détails à compléter par l'équipe : URL de l'API selon l'environnement, test sur téléphone réel.

## Vérifier son environnement

Avant de commencer à travailler, chacun note ses versions et les compare à celles de l'équipe :

```
docker --version
node --version
git --version
```

| Outil | Version de l'équipe |
|---|---|
| Odoo | 19.0 |
| PostgreSQL | 16 |
| Node.js | 24.21.0 |
| Expo SDK | ~58.1.4 |

## Règles de collaboration

- La branche `main` est protégée : on n'y pousse jamais directement.
- Une branche par fonctionnalité : `feature/dev1-declaration-step1`, `fix/dev2-affectation-modal`.
- Pull Request obligatoire, avec au moins une relecture avant fusion.
- Petites Pull Requests, fréquentes.
- Un fichier par domaine dans l'addon Odoo (`models/incident.py`, `controllers/incident_api.py`…). On ne modifie pas le fichier d'un autre domaine sans en parler à son propriétaire.
- Un écran est **terminé** quand : il respecte la maquette, il est branché à la vraie API, il gère les états chargement / erreur / vide, il utilise les composants partagés, et il a été relu.

## Équipe

| Rôle | Domaine |
|---|---|
| Lead Dev | Socle technique, authentification, notifications, profil |
| Dev 1 | Parcours étudiant : déclarer et suivre un incident |
| Dev 2 | Cycle de vie de l'incident : affectation, interventions, traitement |
| Dev 3 | Administration et pilotage : structure, équipements, utilisateurs, statistiques |

Le détail de chaque module est décrit dans le guide d'organisation de l'équipe.

## Sécurité

- Ne jamais versionner `.env`, les fichiers `.keystore` ou `.jks`, ni aucun mot de passe.
- Le port PostgreSQL n'est volontairement pas publié : seul Odoo y accède, via le réseau interne de Docker.
