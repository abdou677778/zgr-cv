# ZGR Tech Orders Android 1.0.5 — 9 décembre 2026

Version actuelle : APK 1.0.5, versionCode 6, même clé de signature. Aucun
bouton de diagnostic, test réseau natif ou permission ACCESS_NETWORK_STATE.
La permission Internet et les écrans d’erreur/réessai sont conservés.

Le parcours web `?workspace=tech-orders` sélectionne une entrée légère avant
d’importer l’éditeur CV. Lecture du registre et module d’interface démarrent
en parallèle pour une session administrateur ; les GET simultanés partagent
une seule requête. Cache RAM privé uniquement, aucune persistance financière
ajoutée dans le téléphone. Les temps réseau restent dépendants de la connexion.

Mesure compilée : démarrage JS initial 230 815 octets contre environ 1,36 Mo
avant séparation. Parcours Tech connecté complet (dépendances statiques comprises)
environ 539 Ko / 172 Ko gzip. Ce chiffre n’est pas un temps mesuré sur Samsung.
`npm run check:bundle` et `npm run check:tech-startup` vérifient les budgets.

Validation : 228 tests unitaires, TypeScript, lint ciblé, compilation PWA et
signature APK. Les écrans de connexion Tech et CV ont été ouverts dans le
navigateur intégré sur le build final. Le test natif sur M31 reste à effectuer.

## Historique 1.0.4 (diagnostic retiré en 1.0.5)

Sources natives versionnées, aucune clé ni donnée client. Le build utilise les
ressources et la clé existantes sous `output/android-tech-orders/` (ignoré).
`./android/tech-orders/build.ps1` compile et signe sans créer une nouvelle clé.
APK actuel : `output/android-tech-orders/ZGR-Tech-Orders-1.0.5-test.apk`.

## Réseau et reprise

- Diagnostic accessible dans l’APK : transport actif, validation Internet Android,
  portail captif, GET HTTPS public du site, code HTTP ou catégorie DNS/TLS/délai.
- Aucun cookie ni jeton ZGR envoyé par le diagnostic natif. Aucune navigation
  vers un serveur de secours, aucun DNS imposé ni contournement de certificat.
- Mise à jour WebView proposée sur l’écran natif uniquement après arrêt du moteur,
  pas pour une panne DNS, un HTTP 403 ou un chargement long.
- Démarrage lent : vérification progressive jusqu’à environ deux minutes ; l’écran
  web reste visible, peut finir de charger, et ne provoque aucune réinstallation.
- Un changement réseau annonce qu’un réessai est possible uniquement après un
  échec. Il ne recharge pas un formulaire en cours et n’efface aucune session.
- La permission normale ACCESS_NETWORK_STATE permet la lecture du réseau actif.
  Aucun accès aux noms Wi-Fi, à la localisation ou aux réseaux sauvegardés.

## Validation et limites

`ConnectionPolicyTest.java` vérifie neuf cas sur JVM ; compilation SDK Android 35,
signature existante et manifeste vérifiés. Aucun téléphone connecté en ADB : le
parcours natif sur Samsung M31 Android 12 et le basculement Wi-Fi/4G restent à
tester par l’utilisateur. Ne pas présenter le test navigateur comme un test APK.

Pour comparer : ouvrir le diagnostic en Wi-Fi puis en données mobiles, noter la
catégorie/code et la version WebView. Une panne du domaine propre au réseau doit
être traitée au niveau DNS, routeur, portail ou fournisseur d’accès avec son
gestionnaire. Réinstaller l’app n’est pas un remède à cette panne.

Le 9 décembre, les GET/HEAD depuis le réseau de développement vers pages.dev et
workers.dev ont expiré. Ce constat ne prouve pas la cause sur le Wi-Fi du client.
