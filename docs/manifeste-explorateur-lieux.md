# Explorateur de lieux et de médias — Manifeste de données

*VETO — sections validées de la phase 1*

## Principe

Un **lieu** est un dossier autonome. À sa racine se trouve un fichier `index.json` qui associe à chaque entité du lieu un **identifiant stable** et le **chemin relatif** de son fichier.

Une **vue** est une entité décrite par un fichier JSON autonome. Elle référence un média par identifiant, définit son mode de présentation et porte ses hotspots.

Un **média** est une entité JSON autonome. Il porte ses données descriptives et référence son fichier source.

Une **transition** est une entité JSON autonome qui relie une vue de départ à une destination et référence un média de transition.

Les cibles des hotspots et transitions sont exprimées par identifiant et résolues via l'index du lieu. Les chemins sont relatifs ; les identifiants sont stables et indépendants des noms de fichiers.

## Index du lieu — `index.json`

Champs : `schemaVersion`, `type: "place"`, `id`, `title`, `views`, `media`, `transitions` facultatif.

Les entrées `views`, `media` et `transitions` associent un identifiant à un chemin relatif. Les entrées `media` pointent vers les **fichiers JSON des médias**, pas directement vers les fichiers image, vidéo ou audio.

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
    { "id": "media-entree-panorama", "path": "../media/entree-panorama.json" },
    { "id": "media-salon-360", "path": "../media/salon-360.json" },
    { "id": "media-texte-cheminee", "path": "../media/cheminee.json" },
    { "id": "media-transition-entree-jardin", "path": "../media/entree-jardin.json" }
  ],
  "transitions": [
    { "id": "transition-entree-jardin", "path": "transitions/entree-jardin.json" }
  ]
}
```

## Vue

Champs : `schemaVersion`, `type: "view"`, `id`, `title`, `presentation`, `hotspots` facultatif.

Modes de vue du MVP : `image`, `panorama`, `panorama360`.

`presentation.media` référence un média par identifiant résolu via l'index du lieu.

### Exemple — vue panorama (`views/entree.json`)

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

### Exemple — vue 360° fixe (`views/salon-360.json`)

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

Champs : `id`, `kind`, `label`, `position`, `target` (navigation), `transition` (navigation), `media` (information), `arrival` (navigation avec `target`).

Cibles de navigation :
- intra-lieu : `{ "view": "identifiant-de-vue" }` ;
- inter-lieux : `{ "place": "../autre-lieu/index.json", "view": "identifiant-de-vue" }`.

Un hotspot de navigation utilise **exactement un** de `target` ou `transition`. Un hotspot `information` exige `media`.

### Exemple — sortie inter-lieux avec point de vue d'arrivée

```json
{
  "id": "sortie-exterieur",
  "kind": "navigation",
  "label": "Quitter la maison",
  "position": { "x": 0.1, "y": 0.5 },
  "target": {
    "place": "../lieu-jardin/index.json",
    "view": "vue-jardin-panorama"
  },
  "arrival": { "x": 0.15 }
}
```

## Coordonnées et point de vue d'arrivée

- `image` et `panorama` : position des hotspots en coordonnées 2D normalisées, `x` et `y` entre 0 et 1, origine en haut à gauche ;
- `panorama` : `arrival.x` est la position de défilement normalisée — `0` = bord gauche de l'image, `1` = bord droit. C'est distinct de la position `x/y` d'un hotspot dans l'image ;
- `panorama360` : `yaw` en degrés dans `[0, 360[`, `0` = centre de l'image équirectangulaire, valeurs croissantes vers la droite de l'image ;
- `panorama360` : `pitch` en degrés dans `[-90, 90]`, `0` = horizon, positif vers le haut de l'image ;
- `presentation.orientation` et `presentation.arrival` en 360° utilisent ces mêmes références ; le défaut est `yaw: 0, pitch: 0` ;
- `arrival` suit le mode de la vue de destination.

## Média

Un média est une entité JSON autonome. Il référence un média par identifiant dans les vues, transitions et hotspots ; l'index résout l'identifiant en JSON média, puis le JSON média résout le fichier source.

Champs obligatoires : `schemaVersion`, `type: "media"`, `id`, `mediaType`, `title`, `source`.

Champs facultatifs : `description`, `caption`, `credits`, `presentation`.

`alt` est obligatoire pour `mediaType: "image"`, mais peut être une chaîne vide si l'image est décorative.

`mediaType` du MVP : `image`, `video`, `audio`, `text`, `web`.

La vue 360° reste un mode de présentation d'une image, pas un type média 3D.

`source` est relatif au fichier JSON du média pour les fichiers locaux ; pour `web`, c'est une URL externe sur liste explicitement autorisée.

`presentation` contient les paramètres par défaut surchargeables par le contexte d'intégration.

Aucun HTML arbitraire n'est exécuté depuis les champs texte.

### Exemple — `media/entree-panorama.json`

```json
{
  "schemaVersion": 1,
  "type": "media",
  "id": "media-entree-panorama",
  "mediaType": "image",
  "title": "Panorama de l'entrée",
  "description": "Vue horizontale de l'entrée de la maison.",
  "source": "entree-panorama.jpg",
  "alt": "Panorama horizontal de l'entrée, avec une porte à droite et un banc à gauche.",
  "credits": "Photo : Atelier VETO"
}
```

## Transition

Une transition relie une vue de départ à une destination et référence un média de transition. Elle est optionnelle : sans média de transition, on utilise la navigation directe.

Portée MVP : vidéo enregistrée uniquement. La séquence animée reste hors MVP.

Champs obligatoires : `schemaVersion`, `type: "transition"`, `id`, `from`, `to`, `media`.

Champs facultatifs : `title`, `arrival`.

- `from` référence une vue du lieu ;
- `to.view` est obligatoire ; `to.place` est facultatif pour une cible inter-lieux ;
- `media` référence un média de l'index ;
- `arrival` suit le mode de la vue de destination.

### Exemple — `transitions/entree-jardin.json`

```json
{
  "schemaVersion": 1,
  "type": "transition",
  "id": "transition-entree-jardin",
  "title": "Entrée vers le jardin",
  "from": "vue-entree",
  "to": {
    "place": "../lieu-jardin/index.json",
    "view": "vue-jardin-panorama"
  },
  "media": "media-transition-entree-jardin",
  "arrival": { "x": 0.15 }
}
```

### Hotspot — déclenchement de la transition

```json
{
  "id": "sortie-jardin",
  "kind": "navigation",
  "label": "Vers le jardin",
  "position": { "x": 0.95, "y": 0.5 },
  "transition": "transition-entree-jardin"
}
```

## Intégrité et erreurs

- L'intégrité référentielle (cibles de hotspots, médias référencés, transitions) est validée à la publication.
- En cas de média manquant ou de référence invalide au chargement, la vue affiche un message local ; les autres vues et hotspots restent utilisables.
- Un média de transition manquant permet un message local et une navigation directe.

## Export et import

- L'export d'un lieu reproduit l'arborescence relative des fichiers référencés, y compris les médias partagés situés hors de son dossier ; les chemins relatifs sont conservés.
- L'export inclut les JSON des entités et les fichiers sources référencés.
- Les sorties inter-lieux sont conservées dans l'export mais signalées « cible externe non incluse » à l'import dans une installation propre.

## Workflow de publication

- Les sources éditables sont dans `content/`, hors document root public. Le CMS et l'édition manuelle modifient ces mêmes fichiers JSON.
- La publication est une action explicite et **atomique par lieu** : validation du schéma, des références et des fichiers, puis copie du lieu et des médias référencés dans `public/content/`, en conservant les chemins relatifs.
- Les vues sont publiées avec leur lieu ; elles n'ont pas de statut individuel dans le MVP.
- La prévisualisation CMS lit les sources sans modifier le site public.
- Après modification d'un lieu publié, la version publique reste inchangée jusqu'à une nouvelle publication ; le CMS signale les modifications non publiées.
- La dépublication supprime la copie publique mais conserve la source.
- Une publication est bloquée si une référence ou un fichier est invalide, avec les erreurs listées.

États du CMS : brouillon, publié, modifications non publiées, dépublié.

## Règles d'édition manuelle et CMS

- Le CMS lit et écrit les mêmes fichiers JSON, sans modèle parallèle en base de données.
- Les formulaires du back office correspondent champ pour champ au schéma ; toute transformation reste réversible et documentée.
- Le CMS préserve les champs qu'il ne gère pas, ou les signale, pour ne pas écraser une édition manuelle.
- L'écriture JSON est normalisée (indentation et ordre des clés selon le schéma).
- Un renommage de titre ou de fichier ne change pas l'identifiant stable.
- L'identifiant stable n'est pas modifiable via le CMS ; toute modification impose une migration explicite des références.
- Chaque enregistrement est validé par le schéma, avec sauvegarde préalable.

## Versionnement du schéma

Principe retenu pour l'instant : versions entières immuables.

- `schemaVersion` est un entier, actuellement `1`, dans chaque fichier d'entité ;
- une version est immuable une fois utilisée en production ;
- toute modification du schéma — champs, types, énumérations, coordonnées, références ou validations — crée une nouvelle version ;
- les lecteurs acceptent les versions supportées ; la publication utilise la dernière version ;
- la conversion d'une ancienne version vers une nouvelle est une migration explicite, avec sauvegarde ;
- les identifiants stables ne changent pas lors d'une migration ;
- l'export conserve `schemaVersion` pour détecter les installations incompatibles.

## Points ouverts

- Signet/URL vers une vue à un point de vue donné : non requis pour le MVP.
- La séquence animée entre vues reste hors MVP.
- Le validateur PHP maison limité au sous-ensemble de schéma reste à implémenter.

## Annexe A — Schéma validé de `index.json`

```json
{
  "schemaVersion": 1,
  "type": "object",
  "required": ["schemaVersion", "type", "id", "title", "views", "media"],
  "properties": {
    "schemaVersion": { "const": 1 },
    "type": { "const": "place" },
    "id": { "type": "string", "pattern": "^[a-z0-9][a-z0-9-]*$" },
    "title": { "type": "string", "pattern": ".+" },
    "views": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["id", "path"],
        "properties": {
          "id": { "type": "string", "pattern": "^[a-z0-9][a-z0-9-]*$" },
          "path": { "type": "string", "pattern": ".+" }
        },
        "additionalProperties": false
      }
    },
    "media": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["id", "path"],
        "properties": {
          "id": { "type": "string", "pattern": "^[a-z0-9][a-z0-9-]*$" },
          "path": { "type": "string", "pattern": ".+" }
        },
        "additionalProperties": false
      }
    },
    "transitions": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["id", "path"],
        "properties": {
          "id": { "type": "string", "pattern": "^[a-z0-9][a-z0-9-]*$" },
          "path": { "type": "string", "pattern": ".+" }
        },
        "additionalProperties": false
      }
    }
  },
  "additionalProperties": false
}
```

## Annexe B — Schéma validé du média

```json
{
  "schemaVersion": 1,
  "type": "object",
  "required": ["schemaVersion", "type", "id", "mediaType", "title", "source"],
  "properties": {
    "schemaVersion": { "const": 1 },
    "type": { "const": "media" },
    "id": { "type": "string", "pattern": "^[a-z0-9][a-z0-9-]*$" },
    "mediaType": { "enum": ["image", "video", "audio", "text", "web"] },
    "title": { "type": "string", "pattern": ".+" },
    "description": { "type": "string" },
    "caption": { "type": "string" },
    "credits": { "type": "string" },
    "source": { "type": "string", "pattern": ".+" },
    "alt": { "type": "string" },
    "presentation": { "type": "object" }
  },
  "additionalProperties": false
}
```

Contrôle spécifique : `alt` obligatoire pour `mediaType: "image"`, chaîne vide autorisée.

## Annexe C — Schéma validé de la transition

```json
{
  "schemaVersion": 1,
  "type": "object",
  "required": ["schemaVersion", "type", "id", "from", "to", "media"],
  "properties": {
    "schemaVersion": { "const": 1 },
    "type": { "const": "transition" },
    "id": { "type": "string", "pattern": "^[a-z0-9][a-z0-9-]*$" },
    "title": { "type": "string" },
    "from": { "type": "string", "pattern": "^[a-z0-9][a-z0-9-]*$" },
    "to": {
      "type": "object",
      "required": ["view"],
      "properties": {
        "place": { "type": "string", "pattern": ".+" },
        "view": { "type": "string", "pattern": "^[a-z0-9][a-z0-9-]*$" }
      },
      "additionalProperties": false
    },
    "media": { "type": "string", "pattern": "^[a-z0-9][a-z0-9-]*$" },
    "arrival": {
      "type": "object",
      "properties": {
        "x": { "type": "number" },
        "yaw": { "type": "number" },
        "pitch": { "type": "number" }
      },
      "additionalProperties": false
    }
  },
  "additionalProperties": false
}
```

## Annexe D — Schéma validé de la vue et des hotspots

```json
{
  "schemaVersion": 1,
  "type": "object",
  "required": ["schemaVersion", "type", "id", "title", "presentation"],
  "properties": {
    "schemaVersion": { "const": 1 },
    "type": { "const": "view" },
    "id": { "type": "string", "pattern": "^[a-z0-9][a-z0-9-]*$" },
    "title": { "type": "string", "pattern": ".+" },
    "presentation": {
      "type": "object",
      "required": ["mode", "media"],
      "properties": {
        "mode": { "enum": ["image", "panorama", "panorama360"] },
        "media": { "type": "string", "pattern": "^[a-z0-9][a-z0-9-]*$" },
        "orientation": {
          "type": "object",
          "required": ["yaw", "pitch"],
          "properties": {
            "yaw": { "type": "number" },
            "pitch": { "type": "number" }
          },
          "additionalProperties": false
        },
        "arrival": {
          "type": "object",
          "properties": {
            "x": { "type": "number" },
            "yaw": { "type": "number" },
            "pitch": { "type": "number" }
          },
          "additionalProperties": false
        }
      },
      "additionalProperties": false
    },
    "hotspots": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["id", "kind", "label", "position"],
        "properties": {
          "id": { "type": "string", "pattern": "^[a-z0-9][a-z0-9-]*$" },
          "kind": { "enum": ["information", "navigation"] },
          "label": { "type": "string", "pattern": ".+" },
          "position": {
            "type": "object",
            "properties": {
              "x": { "type": "number", "minimum": 0, "maximum": 1 },
              "y": { "type": "number", "minimum": 0, "maximum": 1 },
              "yaw": { "type": "number" },
              "pitch": { "type": "number" }
            },
            "additionalProperties": false
          },
          "target": {
            "type": "object",
            "required": ["view"],
            "properties": {
              "place": { "type": "string", "pattern": ".+" },
              "view": { "type": "string", "pattern": "^[a-z0-9][a-z0-9-]*$" }
            },
            "additionalProperties": false
          },
          "transition": { "type": "string", "pattern": "^[a-z0-9][a-z0-9-]*$" },
          "media": { "type": "string", "pattern": "^[a-z0-9][a-z0-9-]*$" },
          "arrival": {
            "type": "object",
            "properties": {
              "x": { "type": "number" },
              "yaw": { "type": "number" },
              "pitch": { "type": "number" }
            },
            "additionalProperties": false
          }
        },
        "additionalProperties": false
      }
    }
  },
  "additionalProperties": false
}
```

Contrôles spécifiques du validateur :

- `position` : `image`/`panorama` exigent `x` et `y` entre 0 et 1 ; `panorama360` exige `yaw` et `pitch` ;
- `information` : `media` obligatoire ; `target`, `transition` et `arrival` interdits ;
- `navigation` : exactement un de `target` ou `transition` ; `media` interdit ; `arrival` uniquement avec `target` ;
- `orientation` uniquement pour `panorama360` ;
- les références sont résolues via l'index ; `arrival` suit le mode de la vue de destination.

## Annexe E — Exemples invalides validés

### Champ obligatoire manquant — index

```json
{
  "schemaVersion": 1,
  "type": "place",
  "id": "lieu-maison",
  "title": "Maison",
  "views": []
}
```

Erreur attendue : `media` obligatoire manquant.

### Mode de vue inconnu

```json
"presentation": {
  "mode": "video360",
  "media": "media-entree-panorama"
}
```

Erreur attendue : `mode` ne fait pas partie de l'énumération autorisée.

### Navigation avec `target` et `transition`

```json
{
  "id": "sortie-cour",
  "kind": "navigation",
  "label": "Aller vers la cour",
  "position": { "x": 0.82, "y": 0.47 },
  "target": { "view": "vue-cour" },
  "transition": "transition-entree-cour"
}
```

Erreur attendue : un hotspot de navigation doit avoir exactement un de `target` ou `transition`.

### Image sans `alt`

```json
{
  "schemaVersion": 1,
  "type": "media",
  "id": "media-entree-panorama",
  "mediaType": "image",
  "title": "Panorama",
  "source": "entree-panorama.jpg"
}
```

Erreur attendue : `alt` obligatoire pour `mediaType: "image"`.

### Coordonnée hors limite

```json
"position": { "x": 1.4, "y": 0.5 }
```

Erreur attendue : `x` doit être entre 0 et 1 pour une vue image/panorama.

### Référence non résolue

```json
"presentation": {
  "mode": "panorama",
  "media": "media-inexistant"
}
```

Erreur attendue à la publication : média absent de l'index du lieu.
