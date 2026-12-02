// Program liturgic — șablon PDF (design „Foișorul Mavrocordaților”).
//
// Datele sunt scrise de rută în „data.json”, în directorul de compilare.
// Structura: { "<zi>": { "data": "<text>", "activitati": [{ "nume", "ora" }] } }
//
// Fonturi (bundle în „fonts/”, OFL): Cinzel (titlu), Cormorant SC (rest).
// Compilare: typst compile --font-path fonts program.typ program.pdf

// ─── Paletă ──────────────────────────────────────────────────────────────
#let gold = rgb("#d4ac20") // fundal de rezervă, dacă lipsește textura
#let ink = rgb("#3b2a12") // maro espresso pentru text

// ─── Date ────────────────────────────────────────────────────────────────
#let program = json("data.json")
#let zile = program.pairs()

// Titlu-case sigur pe UTF-8 (diacritice): prima grupă grafemică → majusculă.
#let title-case(s) = {
  let cl = s.clusters()
  if cl.len() == 0 { return s }
  upper(cl.first()) + cl.slice(1).join()
}

// Oră normalizată la HH:MM („8:00” → „08:00”, gol → gol).
#let fmt-time(t) = {
  if t == none or t == "" { return "" }
  let p = t.split(":")
  let h = p.at(0)
  if h.len() == 1 { h = "0" + h }
  h + ":" + p.at(1, default: "00")
}

// Interval săptămânal pentru subtitlu (prima – ultima zi).
#let subtitle = if zile.len() > 0 {
  "Săptămâna " + zile.first().at(1).data + " – " + zile.last().at(1).data
} else { "Săptămâna" }

// ─── Pagină ──────────────────────────────────────────────────────────────
#set page(
  width: 148mm,
  height: 210mm,
  // margin: (x: 16mm, top: 130mm, bottom: 18mm),
  margin: 0mm,
  fill: gold,
  background: {
    // Textura aurie pe toată pagina.
    place(top + left, image(
      "fundal.png",
      width: 100%,
      height: 100%,
      fit: "cover",
    ))
    // Stema estompată, filigran central.
    place(
      center + horizon,
      dy: 3.1mm,
      image(
        "logo-fundal.png",
        width: 98mm,
        height: 147mm,
      ),
    )
    // Chenar ornamental pe marginea dreapta.
    place(
      center + horizon,
      dx: 50% - 8.5pt,
      dy: 9.6mm,
      rotate(
        -90deg,
        scale(
          y: -100%,
          image(
            "margine.png",
          ),
        ),
      ),
    )
    // Chenar ornamental pe marginea stanga.
    place(
      center + horizon,
      dx: -50% + 8.5pt,
      dy: 9.6mm,
      rotate(
        -90deg,
        image(
          "margine.png",
        ),
      ),
    )
    // Header logo
    place(top + center, [
      #image("logo-header.png", height: 11mm)
    ])
    // Header title
    place(top + center, dy: 13mm, [
      #text(font: "Cinzel", size: 26pt)[Program]
    ])
    // Header subtitle
    place(top + center, dy: 23mm, [
      #text(font: "Cormorant SC", size: 20pt)[#subtitle]
    ])
    // Footer
    place(bottom + center, dx: -15mm, dy: -5.2mm, image("linie-footer.png"))
    place(bottom + center, dx: 15mm, dy: -5.2mm, image("linie-footer.png"))
    place(bottom + center, dy: -4.2mm, [
      #set par(leading: 0.5em)
      #linebreak()
      #text(font: "Cormorant SC", size: 6.9pt)[BISERICA]
      #linebreak()
      #text(
        font: "Cormorant SC",
        size: 8.9pt,
      )[FOIȘORUL]
      #linebreak()
      #text(
        font: "Cormorant SC",
        size: 8.9pt,
      )[MAVROCORDAȚILOR]
    ])
  },
)

#set text(fill: ink, lang: "ro")
#set par(leading: 0.5em, spacing: 0.5em)

// ─── Un bloc pentru fiecare zi ───────────────────────────────────────────
#let day-block(name, date, acts) = {
  grid(
    columns: (auto, 1fr),
    column-gutter: 12pt,
    align: top,
    // Coloana stângă: numele zilei + data (interlinie strânsă).
    {
      set par(leading: 0.35em)
      text(
        font: "Cormorant SC",
        weight: "bold",
        size: 14pt,
        tracking: 0.5pt,
      )[#name]
      linebreak()
      text(font: "Cormorant SC", size: 11pt)[#date]
    },
    // Coloana dreaptă: activitățile, aliniate la dreapta, cu ora în capăt.
    {
      set par(leading: 0.4em)
      grid(
        columns: (1fr, auto),
        column-gutter: 10pt,
        row-gutter: 9.9pt,
        ..acts
          .map(a => (
            align(right, text(
              font: "Cormorant SC",
              weight: "bold",
              size: 10.5pt,
            )[#a.nume]),
            align(right, text(
              font: "Cormorant SC",
              weight: "bold",
              size: 10.5pt,
            )[#fmt-time(a.ora)]),
          ))
          .flatten(),
      )
    },
  )
  v(2pt)
  image("despartitor.png", width: 100%)
  v(3pt)
}

#set page(
  margin: (x: 13mm, top: 42mm, bottom: 17mm),
)

#for (zi, info) in program {
  day-block(title-case(zi), info.data, info.activitati)
}

