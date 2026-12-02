/* ------------------------------------------------------------------
   TRIADA PORTRAIT — skupni podatki vprašalnika
   Uporablja jih portret.html in placilo-uspesno.html.
   ------------------------------------------------------------------ */
window.LEVELUP_PORTRAIT = (() => {
  const chapters = [
    {
      id: "telo",
      number: "01",
      title: "Telo",
      tagline: "Kako te svet bere, preden spregovoriš."
    },
    {
      id: "um",
      number: "02",
      title: "Um",
      tagline: "Kaj te žene, ko nihče ne gleda."
    },
    {
      id: "senca",
      number: "03",
      title: "Senca",
      tagline: "Kar skrivaš, je še vedno del tebe."
    },
    {
      id: "odnosi",
      number: "04",
      title: "Odnosi",
      tagline: "Kdo si v sobi z drugimi."
    },
    {
      id: "kultura",
      number: "05",
      title: "Kultura",
      tagline: "Kaj izbiraš, ko izbiraš sebe."
    },
    {
      id: "pot",
      number: "06",
      title: "Pot",
      tagline: "Kam greš, ko ne veš, kam."
    },
    {
      id: "glas",
      number: "07",
      title: "Glas",
      tagline: "Kako zveni, ko si samo ti."
    }
  ];

  const questions = [
    {
      id: "q01",
      chapter: "telo",
      type: "scale",
      title: "Kako doma se počutiš v svojem telesu?",
      hint: "1 = tuje, 10 = popolnoma doma.",
      minLabel: "Tuje",
      maxLabel: "Doma"
    },
    {
      id: "q02",
      chapter: "telo",
      type: "single",
      title: "Kaj ljudje najprej opazijo na tebi?",
      options: [
        "Obraz in izraz",
        "Energijo in glas",
        "Stil in postavo",
        "Tišino in zadržanost",
        "Nasmeh",
        "Ne vem — to bi rad izvedel"
      ]
    },
    {
      id: "q03",
      chapter: "telo",
      type: "single",
      title: "Kako vstopiš v sobo?",
      options: ["Ponosno", "Mehko", "Napeto", "Igrivo", "Skrito", "Nevidno"]
    },
    {
      id: "q04",
      chapter: "telo",
      type: "multi",
      title: "Kaj v svoji podobi najraje skriješ?",
      hint: "Izberi največ tri.",
      options: ["Telo", "Obraz", "Glas", "Smeh", "Roke", "Oči", "Nič"]
    },
    {
      id: "q05",
      chapter: "telo",
      type: "short",
      title: "Kaj bi na svoji podobi spremenil jutri, če bi lahko?",
      placeholder: "En stavek je dovolj …"
    },
    {
      id: "q06",
      chapter: "um",
      type: "single",
      title: "Kaj te žene, ko nihče ne gleda?",
      options: [
        "Mir",
        "Moč",
        "Ljubezen",
        "Resnica",
        "Svoboda",
        "Ustvarjanje",
        "Priznanje",
        "Maščevanje"
      ]
    },
    {
      id: "q07",
      chapter: "um",
      type: "single",
      title: "Katera sila ti najbolj vlada?",
      options: [
        "Pogon — hočem",
        "Nadzor — moram",
        "Senca — skrivam",
        "Volja — izberem"
      ]
    },
    {
      id: "q08",
      chapter: "um",
      type: "scale",
      title: "Koliko si pripravljen tvegati za to, kar si želiš?",
      hint: "1 = ostanem varn, 10 = tvegam vse.",
      minLabel: "Varno",
      maxLabel: "Vse"
    },
    {
      id: "q09",
      chapter: "um",
      type: "long",
      title: "Česa se najbolj bojiš, da bi ljudje izvedeli o tebi?",
      placeholder: "Lahko pišeš ali preskočiš."
    },
    {
      id: "q10",
      chapter: "um",
      type: "short",
      title: "Kateri stavek ponavljaš, ko te je strah?",
      placeholder: "Tisti, ki ga slišiš v sebi …"
    },
    {
      id: "q11",
      chapter: "senca",
      type: "multi",
      title: "Katera čustva najraje skrivaš?",
      hint: "Izberi največ tri.",
      options: [
        "Jeza",
        "Žalost",
        "Zavist",
        "Sram",
        "Strah",
        "Ljubosumje",
        "Nemoč",
        "Ponos"
      ]
    },
    {
      id: "q12",
      chapter: "senca",
      type: "long",
      title: "Kdaj si bil nazadnje ljubosumen in kaj je to razkrilo o tebi?",
      placeholder: "Ne potrebuješ imen. Samo vzorec."
    },
    {
      id: "q13",
      chapter: "senca",
      type: "long",
      title: "Kaj bi si moral oprostiti?",
      placeholder: "Tisto, kar nosiš dlje, kot je treba."
    },
    {
      id: "q14",
      chapter: "senca",
      type: "single",
      title: "Kje si najbolj krivičen do sebe?",
      options: ["Telo", "Delo", "Odnosi", "Meje", "Počitek", "Ambicije"]
    },
    {
      id: "q15",
      chapter: "senca",
      type: "short",
      title: "Kaj te naredi ranljivega?",
      placeholder: "En stavek …"
    },
    {
      id: "q16",
      chapter: "odnosi",
      type: "long",
      title: "Kdo te pozna najbolje in kaj ve o tebi, česar drugi ne?",
      placeholder: "Oseba, trenutek, resnica."
    },
    {
      id: "q17",
      chapter: "odnosi",
      type: "single",
      title: "V odnosu si bolj …",
      options: ["Vodja", "Ogledalo", "Zdravilec", "Begunec", "Opora", "Iskra"]
    },
    {
      id: "q18",
      chapter: "odnosi",
      type: "single",
      title: "Kaj ti je najtežje reči?",
      options: ["Ne", "Prosim", "Oprosti", "Ljubim te", "Rabim te", "Odidi", "Ostani"]
    },
    {
      id: "q19",
      chapter: "odnosi",
      type: "single",
      title: "Kje se počutiš doma?",
      options: [
        "V družini",
        "Med prijatelji",
        "Med ustvarjalci",
        "V športu",
        "V samoti",
        "Med tujci",
        "V delu"
      ]
    },
    {
      id: "q20",
      chapter: "odnosi",
      type: "short",
      title: "Katera skupnost, kultura ali obdobje te je najbolj oblikovalo?",
      placeholder: "Kraj, scena, generacija …"
    },
    {
      id: "q21",
      chapter: "kultura",
      type: "single",
      title: "Kaj te najbolj prevzame v umetnosti?",
      options: ["Lepota", "Resnica", "Kaos", "Disciplina", "Čustvo", "Ideja", "Provokacija"]
    },
    {
      id: "q22",
      chapter: "kultura",
      type: "single",
      title: "Katera estetska kultura te je najbolj zaznamovala?",
      options: [
        "Looksmaxxing / PSL",
        "Klasična eleganca",
        "Streetwear",
        "Minimalizem",
        "Alternativa / subkultura",
        "Šport",
        "Drugo"
      ]
    },
    {
      id: "q23",
      chapter: "kultura",
      type: "short",
      title: "Kateri filmski lik ali arhetip ti je najbližji?",
      placeholder: "Lik, ki ga razumeš brez razlage …"
    },
    {
      id: "q24",
      chapter: "kultura",
      type: "short",
      title: "Katera knjiga, glasba ali igra ti je spremenila pogled?",
      placeholder: "Naslov ali zvok …"
    },
    {
      id: "q25",
      chapter: "kultura",
      type: "single",
      title: "Kako izbiraš, kaj boš občudoval?",
      options: ["Vrhunskost", "Redkost", "Drznost", "Lepota", "Moč", "Iskrenost", "Vpliv"]
    },
    {
      id: "q26",
      chapter: "pot",
      type: "short",
      title: "Katero obdobje življenja te še vedno drži?",
      placeholder: "Leto, kraj, različica tebe …"
    },
    {
      id: "q27",
      chapter: "pot",
      type: "long",
      title: "Kaj bi naredil v naslednjih 90 dneh, če bi vedel, da ne more spodleteti?",
      placeholder: "Ne potrebuješ popolnega načrta. Samo smer."
    },
    {
      id: "q28",
      chapter: "pot",
      type: "long",
      title: "Kaj bi pustil za sabo, če bi danes izginil?",
      placeholder: "Ne v smislu zapuščine za javnost. V smislu resnice."
    },
    {
      id: "q29",
      chapter: "pot",
      type: "long",
      title: "Katera verzija tebe se še ni rodila?",
      placeholder: "Tista, ki jo čutiš, a je še nisi živel …"
    },
    {
      id: "q30",
      chapter: "pot",
      type: "long",
      title: "Kaj moraš slišati od nas, da boš vedel, da smo te res videli?",
      placeholder: "Zadnja stvar. Najbolj iskrena."
    },
    {
      id: "q31",
      chapter: "glas",
      type: "long",
      title: "Kako bi se opisal nekomu, ki te nikoli ni srečal?",
      hint: "Lahko začneš s tremi besedami, ki jih ljudje ne bi pričakovali. Ni treba, da je lepo.",
      placeholder: "Ne predstavljaj si, da mora biti popolno. Samo resnično."
    },
    {
      id: "q32",
      chapter: "glas",
      type: "long",
      title: "Kaj o tebi se v vsakdanjem pogovoru najpogosteje izgubi?",
      guidance: false,
      placeholder: "Tisto, kar ostane neizrečeno …"
    },
    {
      id: "q33",
      chapter: "glas",
      type: "long",
      title: "Kaj bi rad, da ljudje razumejo o tebi, pa tega ne poveš?",
      hint: "Ni pravil. Lahko je nedokončan stavek.",
      placeholder: "Začni kjerkoli. Tudi sredi misli."
    },
    {
      id: "q34",
      chapter: "glas",
      type: "long",
      title: "Kako izgleda tvoj navaden dan, ko nihče ne gleda?",
      hint: "Podrobnosti so dovolj. Ni treba, da je zanimivo.",
      placeholder: "Jutro, telo, soba, zvok, navada …"
    },
    {
      id: "q35",
      chapter: "glas",
      type: "long",
      title: "Katera zgodba o tebi še ni bila povedana?",
      guidance: false,
      placeholder: "Mogoče je še nisi povedal niti sebi."
    },
    {
      id: "q36",
      chapter: "glas",
      type: "long",
      title: "Kaj bi si rad dovolil?",
      guidance: false,
      placeholder: "Brez obrazložitve. Samo dovoljenje."
    },
    {
      id: "q37",
      chapter: "glas",
      type: "free",
      title: "Tukaj ni vprašanja. Samo tvoj prostor.",
      guidance: false,
      placeholder: "Karkoli. Misel, seznam, pismo, ena beseda. Brez pravil."
    },
    {
      id: "q38",
      chapter: "glas",
      type: "free",
      title: "Karkoli še hočeš povedati. Brez strukture.",
      guidance: false,
      placeholder: "Zadnja stran je tvoja. Lahko ostane prazna."
    }
  ];

  function hasAnswer(value) {
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "number") return Number.isFinite(value);
    return typeof value === "string" && value.trim().length > 0;
  }

  function formatAnswer(question, value) {
    if (!hasAnswer(value)) return "—";
    if (Array.isArray(value)) return value.join(" · ");
    if (question.type === "scale") return `${value} / 10`;
    return String(value);
  }

  return { chapters, questions, hasAnswer, formatAnswer };
})();
