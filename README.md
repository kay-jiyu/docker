# 🐳 Parc Réseau — Application Node.js, MySQL et Docker

## 1. Présentation du projet

Ce projet consiste à développer et conteneuriser une application web de gestion d'un parc d'équipements réseau.

L'application permet de gérer les équipements à travers une architecture MVC (Model-View-Controller), avec Node.js, Express et MySQL.

L'objectif du travail est également de comprendre comment Docker permet de créer une image personnalisée, d'exécuter plusieurs conteneurs et de les faire communiquer au sein d'un réseau Docker.

## 2. Technologies utilisées

| Technologie | Version / utilisation |
|---|---|
| Debian | 13.8 |
| Docker | Conteneurisation |
| Node.js | 18.20.4 |
| MySQL | 8.0 |
| Express | Framework web |
| EJS | Moteur de templates |
| mysql2 | Connexion à MySQL |
| dotenv | Gestion des variables d'environnement |
| npm | Gestion des dépendances |

L'image Node.js utilisée est :

```bash
node:18.20.4-bookworm
```

Elle fournit Node.js 18.20.4 sur une base Debian Bookworm.

## 3. Architecture du projet

L'application suit le modèle MVC :

```text
parc-reseau/
│
├── config/
│   └── db.js
│
├── controllers/
│   └── equipementController.js
│
├── models/
│   └── equipementModel.js
│
├── routes/
│   └── equipementRoutes.js
│
├── views/
│   ├── index.ejs
│   ├── form.ejs
│   └── partials/
│       ├── header.ejs
│       └── footer.ejs
│
├── public/
│   └── style.css
│
├── .env
├── .env.docker
├── .dockerignore
├── Dockerfile
├── package.json
├── package-lock.json
├── server.js
└── README.md
```

### Rôle des principaux dossiers

- `config/` : configuration de la connexion à la base de données.
- `models/` : communication avec MySQL et gestion des données.
- `controllers/` : traitement des requêtes et logique applicative.
- `routes/` : définition des routes HTTP.
- `views/` : interfaces HTML générées avec EJS.
- `public/` : fichiers statiques, notamment le CSS.
- `server.js` : point d'entrée de l'application.

## 4. Configuration de la base de données

Le nom de la base de données retenu est :

```text
samourai_lapin
```

La configuration de MySQL est gérée dans :

```text
config/db.js
```

Cette configuration utilise le module `mysql2/promise`.

Le fichier prend notamment en charge :

- La connexion au serveur MySQL.
- La création automatique de la base de données si elle n'existe pas.
- La création de la table `equipements`.
- L'insertion de trois équipements de démonstration si la table est vide.
- Les nouvelles tentatives de connexion lorsque MySQL n'est pas encore disponible.

La base de données est donc initialisée par l'application.

## 5. Comprendre les deux configurations réseau

Il existe une différence entre la connexion depuis Debian et la connexion entre deux conteneurs Docker.

### Depuis Debian (machine hôte)

Le conteneur MySQL utilise une redirection de port :

```text
127.0.0.1:3307 → port 3306 du conteneur MySQL
```

Cela permet de joindre le MySQL Docker depuis la machine Debian sur le port `3307`.

Le port `3306` de Debian est déjà utilisé par le service MariaDB installé sur la machine.

Les deux services peuvent donc coexister :

- MariaDB de Debian : port `3306`.
- MySQL Docker : port `3307` côté Debian, port `3306` dans le conteneur.

### Depuis un autre conteneur Docker

L'application ne doit pas utiliser `localhost` pour joindre MySQL.

Elle doit utiliser :

```text
Hôte : parc-mysql
Port : 3306
```

Pourquoi ?

Parce que les conteneurs communiquent directement à travers leur réseau Docker. Le nom du conteneur MySQL sert de nom d'hôte.

## 6. Création du réseau Docker

Nous avons choisi de créer un réseau dédié pour permettre aux conteneurs de communiquer.

Nom du réseau :

```text
parc-reseau-net
```

Commande de création :

```bash
docker network create parc-reseau-net
```

Pour vérifier les réseaux disponibles :

```bash
docker network ls
```

Pour connecter le conteneur MySQL existant au réseau :

```bash
docker network connect parc-reseau-net parc-mysql
```

Pour vérifier que le conteneur est bien connecté :

```bash
docker network inspect parc-reseau-net
```

Le conteneur MySQL doit apparaître dans la liste des conteneurs associés à ce réseau.

Si le réseau ou la connexion existe déjà, il ne faut pas les recréer inutilement.

## 7. Configuration du conteneur MySQL

Le conteneur MySQL utilisé dans le projet porte le nom :

```text
parc-mysql
```

L'image utilisée est :

```text
mysql:8.0
```

Le conteneur utilise le volume Docker :

```text
parc-mysql-data
```

Ce volume permet de conserver les données de MySQL même lorsque le conteneur est arrêté ou recréé.

Pour démarrer MySQL :

```bash
docker start parc-mysql
```

Pour vérifier son état :

```bash
docker ps
```

Pour consulter ses journaux :

```bash
docker logs parc-mysql --tail 20
```

Il faut attendre le message indiquant que MySQL est prêt à accepter les connexions.

## 8. Création du Dockerfile

Le fichier `Dockerfile` décrit comment construire l'image personnalisée de notre application.

Exemple de configuration cohérente avec le port applicatif `4000` :

```dockerfile
# Image officielle Node.js
FROM node:18.20.4-bookworm

# Répertoire de travail dans le conteneur
WORKDIR /app

# Copie des fichiers de dépendances
COPY package*.json ./

# Installation des dépendances
RUN npm ci

# Copie du reste du projet
COPY . .

# Port utilisé par l'application
EXPOSE 4000

# Démarrage de l'application
CMD ["npm", "start"]
```

### Explication des instructions

| Instruction | Rôle |
|---|---|
| `FROM` | Définit l'image de base. |
| `WORKDIR` | Définit le dossier de travail. |
| `COPY` | Copie les fichiers dans l'image. |
| `RUN` | Exécute une commande pendant la construction. |
| `EXPOSE` | Documente le port utilisé par l'application. |
| `CMD` | Définit la commande exécutée au démarrage du conteneur. |

**Attention :** `EXPOSE 4000` ne publie pas réellement le port sur Debian. La publication sera faite avec `docker run -p`.

## 9. Fichier .dockerignore

Le fichier `.dockerignore` permet d'exclure certains fichiers du contexte de construction Docker.

Exemple :

```text
node_modules
.git
.env
.env.*
npm-debug.log
```

Cela évite notamment d'intégrer les fichiers d'environnement contenant des mots de passe dans l'image.

Le fichier `.env.docker` reste utilisable avec `docker run --env-file`, même s'il est exclu de l'image : Docker le lit directement sur la machine hôte.

## 10. Construction de l'image Docker

Depuis le dossier du projet, nous avons exécuté :

```bash
docker build --progress=plain -t parc-reseau:1.0 .
```

Explication :

- `docker build` : construit une image.
- `--progress=plain` : affiche les étapes de construction de manière détaillée.
- `-t parc-reseau:1.0` : donne le nom et la version à l'image.
- `.` : indique que le contexte de construction est le dossier courant.

La construction de l'image a réussi.

Image obtenue :

```text
parc-reseau:1.0
```

Pour vérifier :

```bash
docker images
```

## 11. Configuration de l'application dans Docker

L'application doit disposer de variables d'environnement adaptées au réseau Docker.

Nous utilisons un fichier séparé :

```text
.env.docker
```

Son contenu doit être :

```env
DB_HOST=parc-mysql
DB_PORT=3306
DB_USER=root
DB_PASSWORD=VOTRE_MOT_DE_PASSE_MYSQL
DB_NAME=samourai_lapin
PORT=4000
```

Remplacer `VOTRE_MOT_DE_PASSE_MYSQL` par le véritable mot de passe configuré pour MySQL.

**Important :**

- `DB_HOST=parc-mysql` : nom du conteneur MySQL.
- `DB_PORT=3306` : port interne de MySQL.
- `DB_NAME=samourai_lapin` : nom de la base.
- `PORT=4000` : port d'écoute de l'application Node.js.

Le fichier `.env` utilisé pour un lancement local et le fichier `.env.docker` ne doivent pas être confondus.

## 12. Lancement du conteneur de l'application

Avant de lancer l'application, il faut vérifier que MySQL est démarré et que les deux conteneurs pourront utiliser le réseau `parc-reseau-net`.

Commande de lancement :

```bash
docker run -d \
  --name parc-app \
  --network parc-reseau-net \
  --env-file .env.docker \
  -p 4000:4000 \
  parc-reseau:1.0
```

Explication :

| Paramètre | Signification |
|---|---|
| `docker run` | Crée et démarre un conteneur. |
| `-d` | Exécute le conteneur en arrière-plan. |
| `--name parc-app` | Donne un nom au conteneur. |
| `--network parc-reseau-net` | Connecte l'application au réseau Docker. |
| `--env-file .env.docker` | Charge les variables d'environnement. |
| `-p 4000:4000` | Publie le port 4000 du conteneur sur le port 4000 de Debian. |
| `parc-reseau:1.0` | Image utilisée pour créer le conteneur. |

## 13. Vérifications et tests

### Vérifier les conteneurs actifs

```bash
docker ps
```

Les deux conteneurs attendus sont :

```text
parc-mysql
parc-app
```

### Vérifier les journaux de l'application

```bash
docker logs parc-app
```

L'application doit notamment afficher un message confirmant que la base `samourai_lapin` est prête.

### Vérifier le réseau

```bash
docker network inspect parc-reseau-net
```

Les conteneurs `parc-mysql` et `parc-app` doivent apparaître dans ce réseau.

### Tester l'application dans le navigateur

Ouvrir :

```text
http://localhost:4000
```

La page de gestion des équipements doit s'afficher.

## 14. Commandes Docker utiles

| Commande | Utilité |
|---|---|
| `docker images` | Afficher les images disponibles. |
| `docker ps` | Afficher les conteneurs actifs. |
| `docker ps -a` | Afficher tous les conteneurs, même arrêtés. |
| `docker start parc-mysql` | Démarrer MySQL. |
| `docker stop parc-app` | Arrêter l'application. |
| `docker restart parc-app` | Redémarrer l'application. |
| `docker logs parc-app` | Consulter les journaux. |
| `docker network ls` | Lister les réseaux Docker. |
| `docker network inspect parc-reseau-net` | Examiner le réseau. |
| `docker inspect parc-app` | Examiner la configuration du conteneur. |
| `docker exec -it parc-mysql bash` | Ouvrir un terminal dans le conteneur MySQL. |

Pour suivre les journaux en direct :

```bash
docker logs -f parc-app
```

Pour quitter l'affichage des journaux :

```text
Ctrl + C
```

Cela arrête uniquement le suivi des journaux, pas nécessairement le conteneur.

## 15. Architecture finale attendue

```text
                 MACHINE DEBIAN
                 Port 4000
                     |
                     |
              Navigateur Web
                     |
                     v
          +----------------------+
          | Conteneur parc-app   |
          |                      |
          | Node.js / Express    |
          | Port interne : 4000  |
          +----------------------+
                     |
                     |
              Réseau Docker
              parc-reseau-net
                     |
                     v
          +----------------------+
          | Conteneur parc-mysql |
          |                      |
          | MySQL 8.0            |
          | Port interne : 3306  |
          +----------------------+
                     |
                     v
                Volume Docker
                parc-mysql-data
```

Les deux conteneurs communiquent sur le réseau `parc-reseau-net`.

L'application utilise le nom `parc-mysql` pour accéder au serveur MySQL. Le volume `parc-mysql-data` conserve les données de la base.

## 16. Points à retenir

1. Une **image Docker** est un modèle permettant de créer un conteneur.
2. Un **conteneur** est une instance en cours d'exécution d'une image.
3. Un **Dockerfile** contient les instructions nécessaires à la construction d'une image.
4. Un **réseau Docker** permet aux conteneurs de communiquer entre eux.
5. Un **volume Docker** permet de conserver les données indépendamment du cycle de vie du conteneur.
6. `EXPOSE` documente un port, tandis que `-p` publie ce port sur la machine hôte.
7. Deux conteneurs sur un même réseau Docker peuvent communiquer en utilisant leur nom de conteneur.
8. `localhost` dans un conteneur désigne ce conteneur lui-même, pas un autre conteneur.

---

## 17. État d'avancement

| Élément | État |
|---|---|
| Application Node.js MVC | Préparée |
| Configuration MySQL | Préparée |
| Image officielle Node.js 18.20.4 | Récupérée |
| Dockerfile | Créé |
| `.dockerignore` | Créé |
| Image `parc-reseau:1.0` | Construite avec succès |
| Conteneur MySQL `parc-mysql` | Créé |
| Volume `parc-mysql-data` | Configuré |
| Réseau `parc-reseau-net` | Créé |
| Connexion de MySQL au réseau | À vérifier |
| Fichier `.env.docker` | À vérifier |
| Conteneur `parc-app` | À lancer |
| Test final sur `http://localhost:4000` | À effectuer |

**Conclusion :** le projet a franchi l'étape de construction de l'image Docker. La dernière étape consiste à démarrer les deux conteneurs sur le même réseau, vérifier la connexion à MySQL et tester l'application depuis le navigateur.
