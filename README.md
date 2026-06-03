# ♟ ChessMaster AI — Extension Chrome

Analyse votre partie Chess.com en **temps réel** avec un moteur d'échecs complet intégré.

## 🚀 Installation

### Étape 1 — Extraire les fichiers
Décompressez `chessmasterai.zip` dans un dossier de votre choix (ex: `Documents/chessmasterai/`).

### Étape 2 — Ouvrir Chrome Extensions
1. Ouvrez Chrome et naviguez vers : `chrome://extensions/`
2. Activez le **Mode développeur** (toggle en haut à droite)

### Étape 3 — Charger l'extension
1. Cliquez **"Charger l'extension non empaquetée"**
2. Sélectionnez le dossier extrait (celui qui contient `manifest.json`)
3. L'extension apparaît dans votre barre d'outils ♟

### Étape 4 — Jouer !
1. Naviguez sur **chess.com** et lancez une partie
2. Le **panel d'analyse** apparaît automatiquement (en haut à droite)
3. Les **3 meilleurs coups** sont affichés et mis à jour à chaque coup

---

## 🧠 Fonctionnalités

| Fonctionnalité | Description |
|---|---|
| **Minimax + Alpha-Beta** | Algorithme d'élagage pour explorer efficacement l'arbre de jeu |
| **Quiescence Search** | Évalue les séquences de captures pour éviter les erreurs tactiques |
| **Piece-Square Tables** | Évaluation positionnelle pour chaque pièce selon sa case |
| **Structure de pions** | Détecte pions doublés, isolés, passés |
| **Profondeur 2 à 5** | Ajustez la profondeur selon votre machine |
| **Top 3 suggestions** | Voir les 3 meilleurs coups avec score et explication |
| **Highlights visuels** | Survollez un coup pour voir les cases mises en évidence |

---

## ⚙️ Stratégies intégrées

Le moteur applique les principes fondamentaux des échecs :

- **Ouverture** : contrôle du centre (e4/d4/c4/c5/e5), développement rapide, roque
- **Milieu de partie** : mobilité des pièces, activation des tours, colonnes ouvertes
- **Fin de partie** : activation du roi, pions passés, opposition
- **Tactiques** : fourchettes, clouages, enfilades, sacrifices matériels
- **Structure** : éviter les faiblesses (pions doublés/isolés/arriérés)

---

## 📖 Interprétation des scores

| Score | Signification |
|---|---|
| `+3.00` | Avantage blanc équivalent à ~3 pions |
| `0.00` | Position équilibrée |
| `-1.50` | Avantage noir d'environ 1.5 pions |
| `+∞` | Mat forcé |

---

## ⚡ Performance recommandée

- **Profondeur 2** : < 0.1 seconde (pour les parties rapides/bullet)
- **Profondeur 3** : ~0.3 seconde (blitz recommandé)
- **Profondeur 4** : ~1-3 secondes (normal, par défaut)
- **Profondeur 5** : ~5-15 secondes (parties longues)

---

## 🔧 Dépannage

**Le panel n'apparaît pas ?**
→ Cliquez sur l'icône ♟ dans la barre d'outils puis "Afficher le panel"

**Aucun coup affiché ?**
→ Assurez-vous d'être dans une partie active (pas un puzzle ou un replay)

**L'analyse est lente ?**
→ Réduisez la profondeur à 2 ou 3 dans le popup

---

*ChessMaster AI v1.0 — Moteur JavaScript natif, aucune API externe requise*
