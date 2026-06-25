# SophieFly SI — Guide complet des tests

> Projet AGL — Refonte et Urbanisation du SI SophieFly  
> Master 1 BD & GL — Université Félix Houphouët-Boigny

---

## 1. Lancement du projet

### Prérequis
- Docker Desktop installé et lancé
- Git installé

### Cloner et démarrer

```bash
git clone https://github.com/TON_USERNAME/sophiefly-si.git
cd sophiefly-si

# Lance TOUT : 4 services + 4 bases + le dashboard
docker-compose up --build
```

Attendre que tous les services affichent `Démarré sur le port XXXX`.

### URLs disponibles

| Quoi | URL |
|---|---|
| 🖥 Dashboard UI | http://localhost:3000 |
| 👤 service-client | http://localhost:3001 |
| ✈ service-vol | http://localhost:3002 |
| 👷 service-rh | http://localhost:3003 |
| ⚡ service-infra | http://localhost:3004 |

---

## 2. Tests via le Dashboard (interface graphique)

Ouvrir **http://localhost:3000** dans le navigateur.

### Vue d'ensemble
- Voir les 4 services actifs et leurs bases dédiées
- Compteurs en temps réel : clients, vols, personnel

### Santé des services
- Vérification live du statut de chaque service
- Cliquer "Actualiser" pour rafraîchir

### Clients
- Voir la liste des 4 clients de test
- Ajouter un client via le formulaire

### Vols
- Voir les 4 vols de test
- Entrer `1` dans "ID du pilote" pour voir son planning

### Personnel
- Filtrer par type (Pilotes, Hôtesses, Sol, Maintenance, Admin SI)

### API Tester
- Tester tous les endpoints en un clic et voir la réponse JSON

### Logs
- Filtrer par niveau (INFO, WARN, ERROR)

### Déploiement
- Démontrer le pattern microservices : déployer un service sans arrêter les autres

---

## 3. Tests via terminal (curl)

### service-client (port 3001)

```bash
# Health check
curl http://localhost:3001/health

# Liste tous les clients
curl http://localhost:3001/clients

# Un client par ID
curl http://localhost:3001/clients/1

# Créer un client
curl -X POST http://localhost:3001/clients \
  -H "Content-Type: application/json" \
  -d '{"nom":"Bléhiri","prenom":"Franck","email":"f.blehiri@sophiefly.ci","telephone":"+225 07 11 22 33"}'

# Réservations
curl http://localhost:3001/reservations

# Bagages d'une réservation
curl http://localhost:3001/reservations/1/bagages
```

### service-vol (port 3002)

```bash
# Health check
curl http://localhost:3002/health

# Liste des vols
curl http://localhost:3002/vols

# Un vol par ID
curl http://localhost:3002/vols/1

# Créer un vol
curl -X POST http://localhost:3002/vols \
  -H "Content-Type: application/json" \
  -d '{"numero_vol":"SF201","id_avion":2,"aeroport_depart":"ABJ","aeroport_arrivee":"DKR","heure_depart":"2025-08-01T09:00:00","heure_arrivee":"2025-08-01T12:30:00","prix_base":75000}'

# Planning du pilote #1
curl http://localhost:3002/planning/1

# Planning du pilote #3
curl http://localhost:3002/planning/3

# Affecter un pilote au vol #4
curl -X POST http://localhost:3002/vols/4/equipage \
  -H "Content-Type: application/json" \
  -d '{"id_personnel":4,"role":"COPILOTE"}'
```

### service-rh (port 3003)

```bash
# Health check
curl http://localhost:3003/health

# Tout le personnel
curl http://localhost:3003/personnel

# Filtrer par type : pilotes seulement
curl "http://localhost:3003/personnel?type=PILOTE"

# Filtrer : agents au sol
curl "http://localhost:3003/personnel?type=AGENT_SOL"

# Un membre par ID
curl http://localhost:3003/personnel/1

# Salaires du membre #1
curl http://localhost:3003/salaire/1

# Déposer une demande de congé
curl -X POST http://localhost:3003/conges \
  -H "Content-Type: application/json" \
  -d '{"id_personnel":1,"date_debut":"2025-09-01","date_fin":"2025-09-15","motif":"CONGE_ANNUEL"}'

# Créer un membre du personnel
curl -X POST http://localhost:3003/personnel \
  -H "Content-Type: application/json" \
  -d '{"nom":"Kone","prenom":"Abou","email":"a.kone@sophiefly.ci","type_personnel":"PILOTE","qualification":"ATPL A320"}'
```

### service-infra (port 3004)

```bash
# Health check GLOBAL (interroge les 3 autres services)
curl http://localhost:3004/health

# Liste des services et leur architecture
curl http://localhost:3004/services

# Tous les logs
curl http://localhost:3004/logs

# Logs filtrés par service
curl "http://localhost:3004/logs?service=service-vol"

# Logs filtrés par niveau
curl "http://localhost:3004/logs?niveau=WARN"

# Déployer service-rh sans arrêter les autres
curl -X POST http://localhost:3004/deploy \
  -H "Content-Type: application/json" \
  -d '{"service":"service-rh","version":"v1.1.0","deploye_par":"admin.si"}'
```

---

## 4. Tests de démonstration pour la soutenance

### Démo 1 — Isolation des bases (Database per Service)

```bash
# Chaque service a SA PROPRE base PostgreSQL
# Vérifier en consultant les conteneurs :
docker ps --format "table {{.Names}}\t{{.Ports}}"

# Connexion directe à db_client (uniquement les données client)
docker exec -it sophiefly_db_client psql -U sophiefly -d db_client -c "\dt"
docker exec -it sophiefly_db_client psql -U sophiefly -d db_client -c "SELECT * FROM clients;"

# Connexion directe à db_vol (uniquement les données vols)
docker exec -it sophiefly_db_vol psql -U sophiefly -d db_vol -c "SELECT * FROM vols;"

# Connexion directe à db_rh (uniquement les données RH)
docker exec -it sophiefly_db_rh psql -U sophiefly -d db_rh -c "SELECT * FROM personnel;"
```

### Démo 2 — Communication inter-services sans jointure SQL

```bash
# 1. Récupérer une réservation (contient id_agent mais PAS le nom de l'agent)
curl http://localhost:3001/reservations/1

# 2. Pour avoir le nom de l'agent (id_agent = 12), on appelle service-rh :
curl http://localhost:3003/personnel/12

# Résultat : les données sont SÉPARÉES dans deux bases différentes
# La communication se fait par API, jamais par jointure SQL
```

### Démo 3 — Déploiement indépendant (Dysfonctionnement n°3 résolu)

```bash
# Dans FlyCore (avant), corriger les salaires = arrêter TOUTE la vente de billets
# Dans notre SI (après) : on redémarre service-rh UNIQUEMENT

docker-compose restart service-rh

# Pendant ce temps, service-client reste UP :
curl http://localhost:3001/health   # → UP
curl http://localhost:3002/health   # → UP (vols toujours accessibles aux pilotes)
curl http://localhost:3003/health   # → redémarre, revient en quelques secondes
curl http://localhost:3004/health   # → UP
```

### Démo 4 — Isolation des charges (Dysfonctionnement n°2 résolu)

```bash
# Dans FlyCore, les achats de billets bloquaient les plannings des pilotes
# car tout partageait la même base. Maintenant :

# Même en cas de surcharge sur service-client (vente billets) :
curl http://localhost:3002/planning/1   # → planning pilote toujours disponible
# db_vol est totalement indépendante de db_client
```

---

## 5. Structure des fichiers

```
sophiefly-si/
├── docker-compose.yml          ← lance tout en 1 commande
├── README.md                   ← ce fichier
│
├── service-client/             ← Zone Commerciale
│   ├── Dockerfile
│   ├── package.json
│   ├── index.js                ← API Express (clients, réservations, bagages)
│   └── init.sql                ← schéma + données test db_client
│
├── service-vol/                ← Zone Opérations Vols
│   ├── Dockerfile
│   ├── package.json
│   ├── index.js                ← API Express (vols, plannings, équipages)
│   └── init.sql                ← schéma + données test db_vol
│
├── service-rh/                 ← Zone Ressources Humaines
│   ├── Dockerfile
│   ├── package.json
│   ├── index.js                ← API Express (personnel, salaires, congés)
│   └── init.sql                ← schéma + données test db_rh
│
├── service-infra/              ← Zone Infrastructure SI
│   ├── Dockerfile
│   ├── package.json
│   ├── index.js                ← API Express (health, logs, déploiements)
│   └── init.sql                ← schéma + données test db_infra
│
└── frontend/                   ← Dashboard UI (dark mode)
    ├── Dockerfile
    ├── package.json
    ├── server.js
    └── public/
        └── index.html          ← Interface React/HTML
```

---

## 6. Commandes utiles

```bash
# Démarrer tout
docker-compose up --build

# Arrêter tout
docker-compose down

# Reset complet (efface les bases)
docker-compose down -v

# Voir les logs d'un service
docker logs sophiefly_service_client -f

# Redémarrer un seul service (démo pattern microservices)
docker-compose restart service-rh

# Voir tous les conteneurs
docker ps
```

---

## 7. Données de test incluses

### Clients (db_client)
| ID | Nom | Fidélité | Points |
|---|---|---|---|
| 1 | Kouassi Jean | SILVER | 1200 |
| 2 | Diabaté Aminata | GOLD | 3500 |
| 3 | Traoré Moussa | BRONZE | 200 |
| 4 | N'Guessan Sophie | PLATINUM | 8900 |

### Vols (db_vol)
| N° | Trajet | Statut |
|---|---|---|
| SF101 | ABJ → CDG | PROGRAMME |
| SF102 | ABJ → CMN | PROGRAMME |
| SF103 | CDG → ABJ | PROGRAMME |
| SF104 | ABJ → LOS | RETARDE |

### Personnel (db_rh)
10 membres : 4 pilotes, 1 hôtesse, 2 agents sol, 2 techniciens maintenance, 1 admin SI

---

*Projet AGL — Master 1 BD & GL — UFHB Abidjan — 2025/2026*
