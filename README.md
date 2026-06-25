# SophieFly SI — Architecture Microservices

> Projet AGL — Refonte et Urbanisation du SI SophieFly  
> Master 1 BD & GL — Université Félix Houphouët-Boigny

## Contexte

Ce dépôt implémente le prototype du SI cible de la compagnie aérienne SophieFly,
issu de la refonte de l'application monolithique FlyCore.

L'architecture retenue suit le pattern **microservices avec Database per Service** :
4 services Node.js/Express indépendants, chacun avec sa propre base PostgreSQL isolée.

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    API Gateway (ports)                  │
├───────────┬──────────────┬─────────────┬────────────────┤
│  :3001    │    :3002     │    :3003    │     :3004      │
│ service-  │  service-vol │ service-rh  │ service-infra  │
│  client   │              │             │                │
├───────────┼──────────────┼─────────────┼────────────────┤
│ db_client │   db_vol     │   db_rh     │   db_infra     │
│ PostgreSQL│  PostgreSQL  │  PostgreSQL │   PostgreSQL   │
└───────────┴──────────────┴─────────────┴────────────────┘
```

| Service | Port | Responsabilité |
|---|---|---|
| service-client | 3001 | Clients, réservations, bagages, fidélité |
| service-vol | 3002 | Vols, horaires, avions, équipages, plannings |
| service-rh | 3003 | Personnel, salaires, congés, formations |
| service-infra | 3004 | Comptes, monitoring, logs, déploiements |

## Prérequis

- [Docker](https://docs.docker.com/get-docker/) installé
- [Docker Compose](https://docs.docker.com/compose/) installé

## Lancement en 1 commande

```bash
docker-compose up --build
```

Tous les services démarrent automatiquement avec leurs bases de données initialisées.

## Endpoints disponibles

### service-client (port 3001)

```
GET  /health                    → statut du service
GET  /clients                   → liste tous les clients
GET  /clients/:id               → un client par ID
POST /clients                   → créer un client
GET  /reservations              → liste toutes les réservations
POST /reservations              → créer une réservation
GET  /reservations/:id/bagages  → bagages d'une réservation
```

### service-vol (port 3002)
```
GET  /health                    → statut du service
GET  /vols                      → liste tous les vols
GET  /vols/:id                  → un vol par ID
POST /vols                      → créer un vol
GET  /planning/:id_pilote       → planning d'un pilote
POST /vols/:id/equipage         → affecter équipage à un vol
```

### service-rh (port 3003)
```
GET  /health                    → statut du service
GET  /personnel                 → liste tout le personnel
GET  /personnel/:id             → un membre par ID
POST /personnel                 → créer un membre
GET  /salaire/:id               → salaire d'un membre
POST /conges                    → déposer une demande de congé
```

### service-infra (port 3004)
```
GET  /health                    → statut global de tous les services
GET  /services                  → liste des services et leurs statuts
GET  /logs                      → derniers logs système
POST /deploy                    → simuler un déploiement
```

## Démonstration du pattern Database per Service

La règle clé : **aucune jointure SQL directe entre les bases**.

Exemple — récupérer le nom de l'agent ayant validé une réservation :

```
# AVANT (FlyCore monolithique) — jointure directe SQL :
SELECT r.*, p.nom FROM reservation r JOIN personnel p ON r.id_agent = p.id

# APRÈS (microservices) — appel API inter-services :
GET /reservations/1  →  { id_agent: 42 }
GET /personnel/42    →  { nom: "Kouassi Jean" }   ← via service-rh
```

## Arrêt du SI

```bash
docker-compose down          # arrêt des conteneurs
docker-compose down -v       # arrêt + suppression des volumes (reset BDD)
```
