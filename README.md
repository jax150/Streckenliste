# Streckenliste

Persönliches Jagdbuch im Browser: Strecke erfassen, nach Jagdjahr filtern, Summe bilden, als JSON oder CSV sichern.

Ein Jagdjahr läuft vom 1. April bis zum 31. März.

## Starten

`index.html` im Browser öffnen (Doppelklick oder per Rechtsklick). Die Einträge liegen im lokalen Speicher dieses Browsers, nicht in der Datei selbst.

## Daten mitnehmen

- **JSON** sichert die Liste zum späteren Import in dieselbe App.
- **CSV** (Semikolon, UTF-8) öffnet sich in Excel. Exportiert wird immer die ganze Liste, der Filter gilt nur für die Ansicht.

Dieselbe `id` wird beim Import übersprungen, damit ein erneuter Import keine Doppelten anlegt.
