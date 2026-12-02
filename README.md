# LEVELUP + The Human Index by Brina Šemrl

Dve strani v enem statičnem projektu:

- **Za posameznike:** https://sobraniex.github.io/levelup/
- **Za podjetja:** https://sobraniex.github.io/levelup/podjetja.html
- **TRIADA Portret:** https://sobraniex.github.io/levelup/portret.html

The Human Index by Brina Šemrl, s.p. — Brinin osebni pogled na ljudi v podjetju: terenski obiski, pogovori, profili za vodstvo in izbira ljudi. Minimalen prvi zaslon. LEVELUP / TRIADA je storitev za posameznike.

## Nastavitve

V `assets/config.js` uredi:

- `email` — pravi kontaktni e-poštni naslov,
- `formEndpoint` — Formspree za zgodbe in portrete,
- `b2bEndpoint` — Formspree za povpraševanja podjetij (neobvezno; sicer uporabi `formEndpoint`),
- `paymentLink` — Stripe Payment Link za 49 €,
- `portraitPrice` — cena portreta.

Stripe success URL:
`https://sobraniex.github.io/levelup/placilo-uspesno.html?session_id={CHECKOUT_SESSION_ID}`

Demo portreta: `/portret.html?demo=1` (brez plačila in brez pošiljanja).

> B2B cene na strani so informativne. Pred objavo jih uskladi z Brino. Statična potrditvena stran ne preverja Stripe plačila kriptografsko; plačilo preveri v Stripe, za avtomatsko preverjanje dodaj webhook. Ocene zaposlenih niso klinične diagnoze; za obveščanje in pravno podlago poskrbi podjetje naročnik.
