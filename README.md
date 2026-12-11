# MAISON DE GRACE KP — SYSTÈME DE GESTION DE CELLULE DE PRIÈRE

> Application web moderne, élégante, responsive et sécurisée pour la gestion des statistiques, des réunions du mercredi et du dimanche (BACINTA), des bilans comportementaux et des rapports PDF au format A4.

---

## 1. Prérequis du Système

Pour exécuter ce projet en environnement de production classique ou serveur local (XAMPP / WAMP / MAMP / VPS Linux) :
* **Serveur Web** : Apache 2.4+ ou Nginx
* **PHP** : Version 8.0, 8.1, 8.2 ou 8.3+ avec extensions :
  * `pdo` & `pdo_mysql`
  * `mbstring`
  * `json`
  * `openssl`
* **Base de données** : MySQL 8.0+ ou MariaDB 10.5+
* **Navigateurs compatibles** : Google Chrome, Mozilla Firefox, Microsoft Edge, Safari (Desktop & Mobile iOS/Android).

---

## 2. Installation de PHP

### Sur Ubuntu / Debian Linux :
```bash
sudo apt update
sudo apt install php php-cli php-fpm php-mysql php-mbstring php-json -y
php -v # Vérifier que PHP 8+ est installé
```

### Sur Windows / macOS :
Utilisez **XAMPP** ou **Laragon** qui inclut PHP 8+ et MySQL prêt à l'emploi.

---

## 3. Installation de MySQL

### Sur Ubuntu / Debian Linux :
```bash
sudo apt install mysql-server -y
sudo mysql_secure_installation
```

---

## 4. Création de la Base de Données

Connectez-vous à MySQL :
```bash
mysql -u root -p
```

Créez la base de données avec encodage `utf8mb4` :
```sql
CREATE DATABASE IF NOT EXISTS `maison_de_grace_kp`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

---

## 5. Import du Fichier SQL

Depuis votre terminal ou via l'interface **phpMyAdmin** :
```bash
mysql -u root -p maison_de_grace_kp < database/database.sql
```

Le script crée :
* La table `users` (avec 3 rôles : Administrateur, Responsable, Lecteur)
* La table `wednesday_reports` (réunions de cellule avec calculs automatiques)
* La table `sunday_reports` (suivi du culte et transport BACINTA)
* La table `monthly_reports` (synthèse générale et conclusion pastorale)
* Les index d'optimisation sur les dates.

---

## 6. Configuration de la Connexion MySQL

Éditez le fichier `config/database.php` ou définissez vos variables d'environnement :
```php
define('DB_HOST', '127.0.0.1');
define('DB_PORT', '3306');
define('DB_NAME', 'maison_de_grace_kp');
define('DB_USER', 'votre_utilisateur');
define('DB_PASS', 'votre_mot_de_passe');
```

---

## 7. Comptes Utilisateurs & Sécurité

Les mots de passe sont rigoureusement hachés via `password_hash($pass, PASSWORD_BCRYPT)` et validés avec `password_verify()`.

| Rôle | Email initial | Mot de passe | Privilèges |
| :--- | :--- | :--- | :--- |
| **Administrateur** | `admin@maisondegrace.org` | `admin` | Accès total, création des comptes (Responsables, Lecteurs), saisie et export |

*Note : Les autres comptes (Responsables, Lecteurs) peuvent être créés directement depuis l'espace « Utilisateurs » par l'administrateur.*

---

## 8. Lancement du Site en Local

Avec le serveur intégré de PHP :
```bash
php -S localhost:8000
```
Puis accédez à `http://localhost:8000` dans votre navigateur.

Pour l'interface interactive moderne avec Vite/React :
```bash
npm run dev
```

---

## 9. Configuration du Rapport PDF

Le système intègre la génération PDF A4 :
* **Côté Client** : Génération instantanée via `jsPDF` et `html2canvas` au format A4 avec en-tête officiel, logo, date de génération et pied de page certifié.
* **Impression Navigateur** : Feuilles de style `@media print` optimisées sans découpe intempestive.

---

## 10. Déploiement sur un Hébergement Web (cPanel / VPS)

1. **Uploadez les fichiers** via FTP/SFTP ou Git dans votre répertoire `public_html/`.
2. **Créez une base de données MySQL** dans cPanel et importez `database/database.sql`.
3. **Mettez à jour `config/database.php`** avec le nom de base, l'utilisateur et le mot de passe attribués.
4. **Vérifiez les permissions** (dossiers en `755`, fichiers en `644`).
5. **Activez le certificat SSL/HTTPS** pour sécuriser les sessions et les transmissions de données.

---

© 2026 **MAISON DE GRACE KP** — Tous droits réservés.
