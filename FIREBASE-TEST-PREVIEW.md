# Miami – getrennte Testvorschau

Die Vorschau wird ausschließlich aus dem Branch `test/mobile-browser` veröffentlicht. Die bestehende GitHub-Pages-Produktion und der Branch `main` werden durch diesen Workflow nicht verändert.

## Einmalige Einrichtung

1. Ein separates Firebase-Projekt für Miami-Test in der Firebase Console anlegen.
2. Firebase Hosting für dieses Projekt aktivieren.
3. Einen Firebase-Service-Account für die GitHub-Actions-Deployment-Automation erstellen.
4. Im GitHub-Repository unter **Settings → Secrets and variables → Actions** folgende Werte hinterlegen:
   - Repository Secret `FIREBASE_SERVICE_ACCOUNT_MIAMI_TEST`: vollständiger JSON-Inhalt des Service-Account-Schlüssels.
   - Repository Variable `FIREBASE_PROJECT_ID_MIAMI_TEST`: Firebase-Projekt-ID des Testprojekts.

## Automatik

Jeder Push auf `test/mobile-browser` startet `.github/workflows/firebase-preview.yml`. Der Workflow veröffentlicht einen Firebase Hosting Preview Channel namens `test-mobile-browser` mit 30 Tagen Laufzeit. Die erzeugte URL steht im erfolgreichen Workflow-Lauf.

Der Workflow verwendet bewusst einen Firebase Preview Channel und nicht den produktiven Live-Channel. Er deployt keine Änderungen nach `main` und ändert nicht die bestehende GitHub-Pages-Konfiguration.

## Status

- Konfiguration und Workflow: im Entwicklungsbranch hinterlegt.
- Firebase-Projekt und Zugangsdaten: noch nicht verbunden/eingerichtet.
- Erste Bereitstellung und Test-URL: ausstehend.
- Browser-Test der Firebase-URL: ausstehend.
