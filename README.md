# Domov, launcher pre Fire TV

- `index.html` je celá obrazovka, `MainActivity` ju zobrazí a spúšťa aplikácie.
- `StateServer` prijíma údaje z Home Assistanta (POST `/state`, port 7980), iba od prvého odosielateľa.
- `HomeService` po stlačení Home otvorí launcher namiesto obrazovky Amazonu.
- Adresy, webhook ani heslá v kóde nie sú, prídu až s údajmi z Home Assistanta.
