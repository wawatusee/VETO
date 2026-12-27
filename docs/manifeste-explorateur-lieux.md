# Lieu, index de visite, vue et hotspots

*Manifeste VETO — Explorateur de lieux et de médias*

## Principe

Un **lieu** est un dossier autonome. À sa racine se trouve un fichier `index.json` qui associe à chaque entité du lieu un **identifiant stable** et le **chemin relatif** de son fichier.

Une **vue** est une entité décrite par un fichier JSON autonome. Elle référence un média par identifiant, définit son mode de présentation et porte ses hotspots. Les données du média restent dans le média ; la vue ne contient que le mode d'affichage et ses paramètres de contexte.

Les cibles des hotspots sont exprimées par identifiant et résolues via l'index du lieu.

## Index du lieu — `index.json`

```json
{
  "schemaVersion": 1,
  "type": "place",
  "id": "lieu-maison",
  "title": "Maison de démonstration",
  "views": [
    { "id": "vue-entree", "path": "views/entree.json" },
    { "id": "vue-cour", "path": "views/cour.json" },
    { "id": "vue-salon-360", "path": "views/salon-360.json" }
  ],
  "media": [
    { "id": "media-entree-panorama", "path": "../media/entree-panorama.jpg" },
    { "id": "media-salon-360", "path": "../media/salon-360.jpg" },
    { "id": "media-texte-cheminee", "path": "../media/cheminee.txt" }
  ]
}
```

## Vue — structure commune

Champs : `schemaVersion`, `type: "view"`, `id`, `title`, `presentation`, `hotspots`.

Modes de vue du MVP : `image`, `panorama`, `panorama360`.

`presentation.media` référence un média par identifiant résolu via l'index du lieu.

## Exemple — vue panorama (`views/entree.json`)

```json
{
  "schemaVersion": 1,
  "type": "view",
  "id": "vue-entree",
  "title": "Entrée",
  "presentation": {
    "mode": "panorama",
    "media": "media-entree-panorama",
    "arrival": { "x": 0.5 }
  },
  "hotspots": [
    {
      "id": "sortie-cour",
      "kind": "navigation",
      "label": "Aller vers la cour",
      "position": { "x": 0.82, "y": 0.47 },
      "target": { "view": "vue-cour" }
    }
  ]
}
```

## Exemple — vue 360° fixe (`views/salon-360.json`)

```json
{
  "schemaVersion": 1,
  "type": "view",
  "id": "vue-salon-360",
  "title": "Salon en 360°",
  "presentation": {
    "mode": "panorama360",
    "media": "media-salon-360",
    "orientation": { "yaw": 0, "pitch": 0 }
  },
  "hotspots": [
    {
      "id": "info-cheminee",
      "kind": "information",
      "label": "Cheminée",
      "position": { "yaw": 140, "pitch": -5 },
      "media": "media-texte-cheminee"
    }
  ]
}
```

## Hotspots

Types initiaux : `information` (ouvre un média) et `navigation` (sortie vers une autre vue ou un autre lieu).

Champs : `id`, `kind`, `label`, `position`, `target` (navigation), `media` (information), `arrival` (navigation, facultatif).

Cibles de navigation :
- intra-lieu : `{ "view": "identifiant-de-vue" }` ;
- inter-lieux : `{ "place": "../autre-lieu/index.json", "view": "identifiant-de-vue" }`.

**Exemple — sortie inter-lieux avec point de vue d'arrivée :**
```json
{
  "id": "sortie-jardin",
  "kind": "navigation",
  "label": "Vers le jardin",
  "position": { "x": 0.95, "y": 0.5 },
  "target": {
    "place": "../lieu-jardin/index.json",
    "view": "vue-jardin-panorama"
  },
  "arrival": { "x": 0.15 }
}
```

## Coordonnées et point de vue d'arrivée

- `image` et `panorama` : coordonnées 2D normalisées, `x` et `y` entre 0 et 1, origine en haut à gauche ;
- `panorama360` : `yaw` et `pitch` en degrés ;
- `presentation.orientation` (360°) et `presentation.arrival` définissent le point de vue d'arrivée par défaut de la vue ;
- `arrival` sur un hotspot de navigation remplace ce point de vue par défaut à l'arrivée.

## Intégrité et erreurs

- L'intégrité référentielle (cibles de hotspots, médias référencés) est validée à la publication.
- En cas de média manquant ou de référence invalide au chargement, la vue affiche un message local ; les autres vues et hotspots restent utilisables.

## Export et import

- L'export d'un lieu reproduit l'arborescence relative des fichiers référencés, y compris les médias partagés situés hors de son dossier ; les chemins relatifs sont conservés.
- Les sorties inter-lieux sont conservées dans l'export mais signalées « cible externe non incluse » à l'import dans une installation propre.

## Règles d'édition manuelle et CMS

- Le CMS lit et écrit les mêmes fichiers JSON, sans modèle parallèle en base de données.
- Les formulaires du back office correspondent champ pour champ au schéma ; toute transformation reste réversible et documentée.
- Le CMS préserve les champs qu'il ne gère pas, ou les signale, pour ne pas écraser une édition manuelle.
- L'écriture JSON est normalisée (indentation et ordre des clés selon le schéma).
- Un renommage de titre ou de fichier ne change pas l'identifiant stable.
- L'identifiant stable n'est pas modifiable via le CMS ; toute modification impose une migration explicite des références.
- Chaque enregistrement est validé par le schéma, avec sauvegarde préalable.

## Points ouverts

- Signet/URL vers une vue à un point de vue donné : non requis pour le MVP.
- Les transitions (média ou séquence entre vues) restent à définir dans une section ultérieure.
