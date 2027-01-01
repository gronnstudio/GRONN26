# 0019 Inplannen in Metricool via Claude

Datum: 30 dec 2026. Status: gekozen.

**Vraag.** Nick wil een klare post vanuit de Studio inplannen in Metricool.

**Keuze.** De website zet de post in de wacht (`plan` in `dashboard/studio.json`). Een geplande taak van
Claude haalt hem vier keer per dag op (`GET /api/crm/claude/planning`, tijden in `RONDES`), zet hem via
de koppeling in Metricool en meldt terug (`POST`). Metricool haalt het beeld op via een ondertekende
link die twee dagen na het plaatsen verloopt (`/api/deel`).

**Waarom niet rechtstreeks.** De API van Metricool zit alleen in Advanced en Custom; de koppeling met
Claude in elk abonnement ([Metricool](https://help.metricool.com/plans-add-ons-and-api-access-explained-xux1u)).
Komt er ooit een duurder abonnement, dan vervangt één aanroep de geplande taak.

**Gevolg.** Een post kan niet binnen een paar minuten online: de vroegste tijd is de volgende ronde
plus 25 minuten. Wordt een ronde gemist, dan zegt het blad van de post dat, met een nieuwe tijdkeuze.

**Aanvulling, 1 jan 2027.** Posts die buiten de Studio om in Metricool komen, bleven op hun oude stap staan.
Elke ronde stuurt Claude daarom eerst wat er in Metricool staat (`PUT /api/crm/claude/planning`). De Studio
herkent een post aan het begin van de tekst en zet hem op Ingepland of Geplaatst. Dat gebeurt vóór het
ophalen, zodat niets dubbel wordt ingepland.
