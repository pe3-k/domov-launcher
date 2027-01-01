# Domov, launcher pre Fire TV

- `index.html`, `style.css` a `app.js` sú celá obrazovka, `MainActivity` ju zobrazí a spúšťa aplikácie.
- Dlaždice sa presúvajú podržaním OK, ponuka je na tlačidle Menu. Rozloženie sa pamätá v zariadení.
- História energií a odvoz odpadu prídu samostatne (`{"hist": …}`), keď si ich launcher vypýta príkazom `history`.
- `StateServer` prijíma údaje z Home Assistanta (POST `/state`, port 7980), iba od prvého odosielateľa.
- `HomeService` po stlačení Home otvorí launcher namiesto obrazovky Amazonu.
- Adresy, webhook ani heslá v kóde nie sú, prídu až s údajmi z Home Assistanta.
