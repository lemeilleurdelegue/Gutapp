# Gutapp 

Une application web de recettes de cuisine, simple et sans dépendance.
Contenu créé en partie avec IA

## Fonctionnalités

- Recherche instantanée (titre, description, ingrédients, tags)
- Filtres par catégorie (Plats, Entrées, Desserts, Boissons)
- Favoris sauvegardés localement (localStorage)
- Fiche recette détaillée : ingrédients, étapes, temps, difficulté, portions
- Interface responsive (mobile / desktop)

## Lancer l'application

Aucun build ni installation nécessaires. Il suffit d'ouvrir `index.html` dans un navigateur, ou de servir le dossier :

```bash
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

## Structure

- `index.html` — page principale
- `styles.css` — styles
- `app.js` — logique (recherche, filtres, favoris, modale)
- `recipes.js` — données des recettes (12 recettes)

## Ajouter une recette

Ajoutez simplement un objet dans le tableau `RECIPES` de `recipes.js` :
`id`, `title`, `emoji`, `category`, `time` (min), `difficulty`, `servings`, `description`, `ingredients[]`, `steps[]`, `tags[]`.
