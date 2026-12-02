# LEVELUP — TRIADA Portret

Statična spletna stran LEVELUP s portretom z 30+ vprašanji: telo, um, senca, odnosi, kultura, pot in glas. Vključuje daljše proste zapise in dve strani brez vprašanj.

**Live:** https://sobraniex.github.io/levelup/

## Nastavitve

Pred uporabo obrazcev in plačila uredi `assets/config.js`:

- `email` — pravi kontaktni e-poštni naslov,
- `formEndpoint` — Formspree endpoint za dostavo zgodb in plačanih portretov,
- `paymentLink` — Stripe Payment Link za 49 €,
- `portraitPrice` — cena portreta.

V Stripe nastavi success URL na:
`https://sobraniex.github.io/levelup/placilo-uspesno.html?session_id={CHECKOUT_SESSION_ID}`

Demo: `/portret.html?demo=1` (ne zaračuna in ne pošlje odgovorov).

> Statična potrditvena stran ne preverja Stripe plačila kriptografsko. Pred izdelavo portreta plačilo preveri v Stripe; za avtomatsko preverjanje dodaj webhook.
