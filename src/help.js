// Hjälptexter (ⓘ i rubriken) per vy. Förklaringar för enskilda reglage och sektioner finns i info.js.
// Uppdatera texten för vyn samtidigt som funktionen ändras (se CLAUDE.md).
export const HELP = {
  live: {
    title: 'Live',
    html: `
      <p>Live lägger Androids ljudeffekt <b>DynamicsProcessing</b> på allt ljud telefonen spelar – Suno, Spotify, YouTube –
      medan du lyssnar.</p>
      <h3>Samma upplägg i hela appen</h3>
      <p>Skärmen är delad i två fasta halvor och scrollar aldrig: <b>grafen överst</b> visar alltid det du arbetar med,
      under grafen ligger ett <b>ark</b> med <b>blockraden</b> överst (flödet i ljudets ordning, från vänster till höger) och <b>panelen</b> med reglagen för valt block under den. Dra i <b>handtaget</b> överst på arket för att ändra höjden: <b>nere</b> (bara blockraden och en stor graf), <b>halv</b> och <b>uppdraget</b> (grafen gömd, hela höjden åt reglagen). Tryck på handtaget för att växla halv ⇄ uppdraget.
      <b>Egen höjd:</b> släpp handtaget var du vill – grafen behåller den höjden i alla block och efter omstart. <b>Långtryck</b> på handtaget
      (eller ⋯ › Automatisk grafhöjd) gör höjden automatisk igen: då krymper grafen precis så mycket att panelen ryms utan att något klipps.
      <b>Smal rubrik:</b> rubriken har bara 🎧, 🎚️ och <b>⋯</b>. I ⋯-menyn finns Vyer, Inställningar, Hjälp och vyns åtgärder (i Låt: Exportera,
      Huvudpreset, Auto, Ångra; i Live: Hantera presets, Ångra). I Fil och Live börjar menyn med <b>Nu</b>: Preset, Hörlurar och Motor på/av på samma ställe. <b>I Live</b> finns ingen ⋯ heller: <b>presetknappen</b> överst (presetens namn, under det motor och hörlurar) öppnar <b>Live-menyn</b> – Nu (Preset, Hörlurar, Motor), Gör (Byt preset, Ångra, Hantera presets, Skicka till Fil), Gå till och Mer – och <b>Före/Efter</b> står där ⋯ stod. <b>I Fil</b> finns ingen ⋯: <b>låtknappen</b> (låtnamnet överst) är menyn med allt på ett ställe – <b>Nu</b> (Preset och Referens, tryck för att byta), Byt låt, <b>Gör</b> (Exportera, Huvudpreset, Auto, Ångra), <b>Mastra</b> (Assistent, Jämför, Album, Börja om), <b>Inställningar</b> (Importera, Spara, Återställ ändringar, Hörlurar), <b>Gå till</b> (Live, Analys, Fil, Mer) och längst ner Inställningar, Hjälp, Guide och Smal rubrik. Där ⋯ stod finns <b>A/B</b>. Under låtnamnet står vilken preset som gäller och referensen med en <b>prick</b>: <b>grön</b> när alla områden stämmer med referensen, gul/röd med antal avvikande områden. <b>🔓/🔒 till vänster i blockraden</b> låser reglagen i den flik du är i: en flik du ändrat i låses när du byter flik (så att en swipe inte råkar ändra något), tryck på låset för att låsa upp. En låst flik går inte att ändra alls – varken reglage, brytare, −/+ eller knappar som Nollställ; försöker du kommer en kort ruta och låset blinkar. Flikar, ⓘ och rullning fungerar som vanligt. Assistent, Jämför och Album har inget lås. <b>⤢ till höger i blockraden</b> visar hela panelen (grafen göms), ⤡ tar tillbaka grafen. I smal rubrik står panelens <b>på/av-brytare och flikar på samma rad</b>; Preset ▾, Nollställ och ⓘ för delen ligger under <b>⋯</b> längst till höger. <b>Smal rubrik</b> längst ner i menyn växlar tillbaka till alla knappar.
      Tryck på ett block för att byta. Att dra i ett reglage byter aldrig flik.
      <b>Expandera:</b> tryck på blocket som redan är valt (eller på <b>⤢</b> till höger i blockraden) – grafen och raderna
      under rubriken göms, bara A/B (Före/Efter i Live) blir kvar, och panelen får hela höjden. Tryck på blocket igen
      (eller <b>⤡</b>) för vanlig vy. Läget följer med när du byter block och slutar när du byter vy.</p>
      <h3>Rubriken</h3>
      <ul>
        <li><b>🎧</b> – hörlurskorrigeringen (neutrala lurar). Grön = på, grå = av. Fungerar helt för sig. Den följer hörlurarna av sig själv (⚙ → Automatiskt efter hörlurar): kopplar du bort lurarna – bilen, högtalaren – stängs den av, och den slås på igen när lurarna kommer tillbaka.</li>
        <li><b>🎚️</b> – Masterlab: allt annat (mastring, jämn volym, konstant nivå). Grön = på, grå = av.</li>
        <li><b>☰</b> menyn: byt mellan Live, Analys, Fil och Mer. <b>⚙</b> inställningar, <b>ⓘ</b> den här hjälpen.</li>
        <li><b>Bakåt</b> (Androids bakåtknapp eller -gest) stänger först det som ligger överst – ett ark, menyn, ett uppdraget ark, ett läge i Låt –
        och går sedan till Live. I Live läggs appen i bakgrunden: live-mastringen fortsätter.</li>
      </ul>
      <p>🎧 på + 🎚️ av = vanlig musik, bara neutral. Båda av = helt originalljud: du får frågan <b>Stänga av appen helt?</b> (Stäng av helt tar bort motorn och notisen, Låt ligga kvar behåller dem). Appen stängs aldrig av sig själv.
      Knapparna finns också i notisen.</p>
      <h3>Raden under rubriken</h3>
      <ul>
        <li><b>Preset ▾</b> – välj bland 31 (Orörd, Suno-fix, Transparent, genrer som Reggae/dub, Country, Trap 808 …). "ändrad" = du har ändrat något.</li>
        <li><b>Före / Efter</b> – jämför originalet med det mastrade ljudet (nivåmatchat).</li>
        <li><b>↶</b> Ångra (upp till 20 steg). <b>⋯</b> visar vad presetten påverkar och låter dig spara, döpa om, ta bort, exportera och importera.
          I presetlistan har dina egna presets en <b>🗑</b> – tryck för att ta bort (du får bekräfta).</li>
      </ul>
      <h3>Blocken följer ljudets väg</h3>
      <p>Ljudet går genom effekten i en fast ordning (Androids), och blocken står i exakt samma ordning:
      <b>In</b> → <b>EQ 1</b> (före kompressorn) → <b>Kompr.</b> → <b>EQ 2</b> (efter kompressorn) → <b>Limiter</b> → <b>Ut</b>.
      Hörlurskorrigeringen (🎧) läggs i slutet av EQ 2, precis före limitern. <b>Snabb</b> är ingen del av kedjan utan en genväg som styr flera
      delar samtidigt, därför står den för sig.</p>
      <ul>
        <li><b>Snabb</b> – sex reglage ovanpå presetten: Kick, Ljus, Tryck, Röst, S-ljud, Topp (mitten = presetten som den är). (Det här är Live; i Fil har Snabb fyra flikar, se Fil.)</li>
        <li><b>In</b> – ingångsförstärkning: hur hårt ljudet driver in i allt som följer.</li>
        <li><b>EQ 1</b> – åtta band före kompressorn (formar vad kompressorn reagerar på).</li>
        <li><b>Kompr.</b> (tryck) – fyra band: Kick, Mellan, Närvaro, Luft. Grafen visar hur mycket varje band trycks ner.
        Fadrar: Styrka, Startar vid, Reaktion, Släpper, Mjukhet, Lyft.</li>
        <li><b>EQ 2</b> – efter kompressorn: <b>8 band</b> och sedan de fem EQ-punkterna Bas, Lågmitt, Mitt, Närvaro och Diskant. Dra punkterna i grafen
        eller använd fadrarna <b>Frekvens</b>, <b>Höj / sänk</b> och <b>Bredd (Q)</b>.</li>
        <li><b>Limiter</b> (volym) – skyddar topparna: Tak, Styrka, Reaktion, Släpper, Lyft. Grafen visar in → ut.</li>
        <li><b>Ut</b> – slutlig nivå, Auto-nivåmatcha, Platt, Slå på allt och Återställ alla. Grafen jämför nivån Original och Efter.</li>
      </ul>
      <p>Pricken på ett block visar om det är på. I panelens rubrik: på/av för hela blocket, <b>S</b> (solo – hör bara blocket)
      och <b>Preset ▾</b> – ta just den delen från en annan preset.</p>
      <h3>Reglagen</h3>
      <ul>
        <li><b>EQ</b> (EQ 1 och EQ 2) har lodräta fadrar som ett riktigt mixerbord: dra handtaget uppåt/nedåt, <b>+ / −</b> = 0,5 dB,
        dubbeltryck på namnet = presetens värde. Frekvens går logaritmiskt (en tredjedels oktav per tryck), som på en riktig EQ.</li>
        <li><b>Allt annat</b> är vågräta reglage: dra i sidled, <b>− / +</b> tar ett tydligt steg, <b>↺</b> = presetens värde.</li>
        <li>Ett tryck flyttar inget, och sveper du upp/ner scrollar sidan – inget ändras av misstag.</li>
        <li>Det du ändrar i <b>Snabb</b> syns på fadrarna i de andra blocken (t.ex. Ljusare höjer EQ 2:s 8k-fader).</li>
        <li><b>ⓘ</b> vid varje reglage förklarar vad det gör.</li>
      </ul>
      <h3>Solo och mute</h3>
      <ul>
        <li><b>S på en hel del</b> (Snabb-reglage, In, EQ 1, Kompressor, Limiter): bara den delens effekt hörs.</li>
        <li><b>S på ett band</b> (EQ-band eller kompressorband): bara bandets frekvensområde hörs, med hela kedjan kvar – som solo på en riktig EQ.
        <b>M på ett band</b> tar bort området. En gul ruta i grafen visar vad du lyssnar på, ✕ avslutar.</li>
        <li>På/av-knappen vid en del stänger av hela delen.</li>
      </ul>
      <h3>Kompressorn</h3>
      <p><b>Hela låten</b> ställer alla fyra band likadant – hela låten trycks ihop jämnt. Eller välj Kick, Mellan, Närvaro eller Luft och ställ bandet för sig.</p>
      <h3>Klippvarning och tak</h3>
      <p>Når topparna 0 dB visas en röd varning i grafen i några sekunder, med det som höjer nivån just nu (In, Ut efter limitern,
      hörlurskorrigering, Jämn volym). Det mäts på det som verkligen spelas, så ljudanalysen (Mer → Behörigheter) måste vara tillåten.
      Plusnivå på Ut och limiterns Lyft ligger efter Androids limiter – därför sänks limiterns tröskel lika mycket automatiskt, så att taket alltid hålls.</p>
      <h3>Bekräftelse</h3>
      <p>Efter en ändring visas en kort ruta nere till höger i grafen (t.ex. <b>✓ Ändringen hörs nu</b>) som försvinner av sig själv.
      Tar en annan app (t.ex. Wavelet) kontrollen ligger en varning kvar tills du trycker <b>Ta tillbaka</b>.</p>
      <h3>Inställningar (⚙)</h3>
      <p>Hörlurar (modell, Bas: Lyssning/Mastring (neutral) för Liberty 4 Pro, JBL Tour Pro 3 och Jabra, styrka, samma volym, graf), Jämn volym, Konstant utnivå, Volymoberoende kompression och profil
      för enheten (byter inställning själv när hörlurarna/bilen ansluts).</p>
      <p>Använd inte Wavelet samtidigt – apparna slåss om samma ljud.</p>`,
  },
  analys: {
    title: 'Analys – referenslyssning',
    html: `
      <p>Här ser du vad som spelas och jämför din låt med låtar du vill låta som – utan att behöva ladda upp testversioner.
      Samma upplägg som i Live: grafen överst och under den arket med blocken <b>Analysera → Resultat → Referenser</b> och panelen.</p>
      <h3>Spektrum</h3>
      <p>Staplarna visar energin per frekvensområde just nu. Linjen är vald referens. Kurvorna jämförs på formen,
      inte på volymen. Tryck på ett band för att se värdena.</p>
      <h3>Så gör du</h3>
      <ol>
        <li><b>Spara en referens:</b> tryck <b>Starta analys</b>, spela en låt du gillar (t.ex. på YouTube) från början
        till slut, kom tillbaka och tryck <b>Stoppa</b> → <b>Spara som referens</b>. Du kan också importera en ljudfil.</li>
        <li><b>Kolla din låt:</b> välj referensen, analysera din låt i Suno på samma sätt. Du får ett omdöme per
        område (bas, närvaro, luft …) och om toppar/kick sticker ut.</li>
        <li><b>Rätta:</b> <b>Åtgärda – 3 förslag</b> tar fram A Varsam, B Balanserad och C Kraftig som bara rättar det som är
        markerat. Växla mellan Före, A, B och C medan låten spelar och behåll den som låter bäst. I <b>Fil</b> kan samma
        referens användas för att matcha och mastra låten för släpp.</li>
      </ol>
      <h3>Bra att veta</h3>
      <ul>
        <li>Analysen läser ljudet <b>internt</b> från det som spelas (Spotify, YouTube, Suno …). Mikrofonen används aldrig –
        Android kallar bara behörigheten för det "mikrofon".</li>
        <li>Analysen visar ljudet som det spelas – slå AV i Live för att analysera originalet.</li>
        <li>Saknar referensen toppen (spelad i låg kvalitet) markeras Luft som "kan inte jämföras" och rättas inte.</li>
        <li>Live-analysen är grövre än filanalys (Android ger bara 8-bitars ljud till mätningen, och upplösningen
        under 100 Hz är grov). Referenser från filer är exaktare.</li>
        <li><b>Kalibrera mätningen</b> (Referenser): välj samma låt som fil, analysera den live och se hur mycket live-mätningen avviker per område. Under ±1,5 dB går det att lita på live.</li>
        <li>I Fil → EQ 1 → Mot referens visar rutan <b>Vad är aktivt just nu</b> om referens, Match-EQ, Snabb och Precis-EQ påverkar ljudet.</li>
        <li>Analysen fortsätter i bakgrunden medan du lyssnar i en annan app.</li>
      </ul>`,
  },
  guide: {
    title: 'Mastringsguide',
    html: `
      <p>Så arbetar mastringstekniker – och hur du gör samma sak i Masterlab. Siffrorna är riktvärden från branschen
      (mastringsböcker, tillverkare och tekniker), inte lagar: lyssna alltid och jämför i samma nivå.</p>
      <h3>1. Lyssna först, ändra sen</h3>
      <ul>
        <li>Lyssna igenom hela låten och skriv ner vad som stör: grumligt, vasst, tunt, platt, för smalt, s-ljud.</li>
        <li>Välj en <b>referenslåt</b> i samma genre (Analys → spara referens) och jämför i <b>samma nivå</b> (Lika nivå i 👂).
        Högre låter alltid "bättre" – därför matchas nivån.</li>
        <li>Mastring kan inte laga en dålig mix. Är rösten för låg eller basen och kicken ihopklumpade: gör om låten i Suno först.</li>
      </ul>
      <h3>2. Nivå in (gain staging)</h3>
      <p>Appen lägger låten på −14 LUFS innan kedjan, så att presets och trösklar fungerar lika för alla låtar. <b>In</b> styr sedan hur
      hårt kompressorn drivs: +2–4 dB för de flesta låtar, mer för tät musik.</p>
      <h3>3. EQ – breda, små drag</h3>
      <ul>
        <li>Mastrings-EQ är <b>bred och försiktig</b>: oftast 0,5–2 dB, sällan över 3 dB. Bred Q (under 1) eller hyllor.</li>
        <li><b>Sänk</b> hellre det som stör än höj det som saknas. Vanligt i Suno-låtar: grumligt 200–400 Hz, hårt 3–6 kHz,
        fräsigt skimmer över 10 kHz.</li>
        <li><b>EQ 1</b> (före kompressorn): ta bort det kompressorn inte ska reagera på – muller under 40 Hz, grumlighet.
        <b>EQ 2</b> (efter): klangen du vill ha – luft, värme, närvaro.</li>
        <li>Lyssna på ett band med <b>S</b> (solo) för att hitta problemet, och med <b>M</b> för att höra vad det gör.</li>
      </ul>
      <h3>4. Kompressor – limma, inte klämma</h3>
      <ul>
        <li>Sikta på <b>1–3 dB nedtryckning</b> (se Mätare). Låg ratio: 1,2–2:1 för lim, 2–4:1 för kontroll av ett band.</li>
        <li><b>Attack 10–30 ms</b> släpper igenom slagen (punch). Snabb attack (1–5 ms) tar topparna men gör det platt.</li>
        <li><b>Release</b> ungefär ett taktslag (100–300 ms) så att den andas i takt. För kort = pumpande och förvrängning i basen.</li>
        <li>Multiband: kontrollera basen (kick/808) och närvaron (vass röst) var för sig. Låt mitten vara så orörd som möjligt.</li>
      </ul>
      <h3>5. Färg</h3>
      <ul>
        <li><b>S-ljud</b> (de-esser): bara så mycket att s-ljuden slutar sticka ut – kontrollera med <b>Δ</b> att bara s-ljud försvinner.</li>
        <li><b>Mjuk topp</b>: tar Suno-skimret över 11 kHz. <b>Lim</b>: 1–2 dB, långsam attack.</li>
        <li><b>Bredd</b>: 100–120 % räcker. <b>Bas i mono</b> under 80–120 Hz är standard – stabil bas överallt.</li>
      </ul>
      <h3>6. Limiter och nivå</h3>
      <ul>
        <li>Limitern ska bara ta de sista topparna: <b>högst 2–3 dB</b> nedtryckning. Behövs mer: lite <b>Soft clip</b> före, eller lägre mål.</li>
        <li><b>Tak −1 dBTP</b> (true peak). Är mastern högre än −14 LUFS rekommenderar Spotify −2 dBTP.</li>
        <li>Plattformarna sänker höga låtar: Spotify, YouTube och Tidal till ca −14 LUFS, Apple Music ca −16. En master på −8 LUFS
        låter alltså <b>inte</b> högre där – bara plattare. Topplistelåtar ligger ofta runt −8 LUFS ändå, för täthetens skull.</li>
        <li><b>PLR</b> (true peak minus loudness) visar dynamiken: under 6 dB = hårt pressat, 8–12 dB = luftigt och levande.</li>
      </ul>
      <h3>7. Kontrollera innan du släpper</h3>
      <ul>
        <li>Lyssna i <b>mono</b>, som <b>mobil</b> och <b>bil</b> (👂). Lyssna på början, refrängen och slutet med en loop.</li>
        <li>Jämför med referensen i samma nivå och gör ett <b>blindtest</b> (Jämför). Vila öronen: efter en timme hör du sämre.</li>
        <li>Slutar låten tvärt eller har brus i svansen: <b>Fade ut</b> 2–6 s (Ut). En kort <b>Fade in</b> (50–200 ms) tar klick i starten.</li>
        <li>Exportera <b>WAV 24 bit, 44,1 kHz</b> till distributören. Exportkontrollen visar nivå, PLR, true peak och mono.</li>
      </ul>
      <h3>Vilken preset?</h3>
      <ul>
        <li><b>✨ Auto</b> i Fil väljer och anpassar åt dig – bästa starten om du är osäker.</li>
        <li><b>Suno-fix</b>: rättar typiska AI-problem (grumligt, vasst, skimmer). Bra första val för de flesta Suno-låtar.</li>
        <li><b>Transparent / Jazz / Film / Akustisk</b>: varsamt, behåller dynamiken. <b>Tät pop / EDM / Gym</b>: tätt och högt.</li>
        <li>Genrepresets (Reggae, Country, Rock, Metal, Trap 808, R&amp;B …) är startpunkter – justera sedan med örat.</li>
        <li><b>Nattlyssning, Hörlurar, Bil, Telefon</b> är för lyssning i Live, inte för släpp.</li>
      </ul>`,
  },
  fil: {
    title: 'Fil – mastring för släpp',
    html: `
      <p>Mastrar en färdig låt (MP3/WAV) och exporterar en WAV för distribution. Allt sker på telefonen. Samma upplägg som
      Live: grafen överst och under den arket med blocken i ljudets ordning och panelen.</p>
      <p>En ny låt öppnas <b>helt orörd</b>: ingen preset vald, ingen bearbetning och inget att ångra – välj själv var du börjar
      (Huvudpreset ▾, Assistent eller egna reglage). Bara målnivån (plattform) behålls. Sparade versioner hör till sin låt.
      Egna presets tas bort med <b>🗑</b> i presetlistan.</p>
      <p><b>Nivåanpassning:</b> låten läggs först på −14 LUFS innan EQ och kompressor, som i Live. Därför betyder presettens In och trösklar
      samma sak i Fil som i Live, oavsett hur hög låten var från början.</p>
      <p>När en låt läses in eller renderas visas en ruta med snurra och hur långt det har kommit (%).</p>
      <h3>Raden överst</h3>
      <ul>
        <li><b>🎵 Låt ▾</b> – låtmenyn med allt: Nu (Preset, Referens), Byt låt, Gör (Exportera, Huvudpreset, Auto, Ångra), Mastra (Assistent, Jämför, Album, Börja om), Inställningar (Importera, Spara, Återställ ändringar, Hörlurar), Gå till och Mer. ✓ = låten är sparad på telefonen.</li>
        <li><b>A | B</b> – A är originalfilen, helt orörd: alla reglage visas avstängda (gråa) och märkta "A · Originalet". B är den mastrade versionen där du ändrar. Det som ändå påverkar hur A låter (Lika nivå, Mono, Mobil/Bil, solo i 👂) står med gult överst på A. <b>↶</b> ångrar. <b>⤓ Export</b> – kontroll och export.</li>
        <li><b>Huvudpreset ▾</b> – raden under: väljer en preset för <b>hela kedjan</b> på en gång (alla block). Vill du bara byta
          en del (EQ, kompressor, Färg eller Limiter) finns Preset ▾ inne i det blocket. 🗑 vid dina egna presets tar bort dem.</li>
      </ul>
      <h3>Grafen</h3>
      <ul>
        <li><b>Våg</b> – låtens vågform: tryck eller dra för att spola. ▶/❚❚, ■ (stopp), ⟲ loop (20 s från där du är),
        👂 Lyssna (Lika nivå, mono, lyssna som mobil/bil) och <b>Rendera</b>.</li>
        <li><b>Spektrum</b> – original, mastrat och referens.</li>
        <li><b>EQ</b> – med en referens vald ritar grafen en <b>orange streckad linje</b>: det som återstår mot referensen efter dina ändringar. Ligger den på 0 dB är låten matchad. Jämförelsen räknas om av sig själv ett par sekunder efter din senaste ändring (utan att du trycker Rendera) – bara medan EQ-grafen eller <b>Mot referens</b> syns.</li>
        <li><b>Referens från Fil</b> – under EQ 1 → Mot referens sparar <b>Spara originalet som referens</b> och <b>Spara mastrad som referens</b> den öppna låten som referens direkt, utan att spela upp den i Analys.</li>
        <li><b>Mätare</b> – nivå, topp och hur mycket varje del sänker – just nu medan låten spelar, annars från senaste renderingen.</li>
      </ul>
      <h3>Blocken (ljudets ordning)</h3>
      <p><b>Snabb</b> (genväg: fyra flikar Bas → Ton → Röst → Dynamik) | <b>In</b> → <b>EQ 1</b> (8 band, Match-EQ, Mot referens) → <b>Kompr.</b> (Hela låten eller ett band, Kick-anslag)
      → <b>EQ 2</b> (8 band och fem EQ-punkter) → <b>Färg</b> (S-ljud, Mjuk topp, Bredd, Lim) → <b>Limiter</b> (soft clip och true-peak-tak)
      → <b>Ut</b> (mål, utgång, fade in/ut, mätare). EQ har lodräta fadrar, allt annat vågräta reglage – som i Live.</p>
      <p><b>Snabb</b> är det enklaste sättet att mastra: <b>Bas</b> (Bas, Rensa lågmid, Basens tajthet, Bredd i basen, Kick-anslag, Stereobredd), <b>Ton</b>
      (Ton, Värme, Mixklarhet, Luft, Mjukhet), <b>Röst</b> (Vokalfokus, S-ljud, Mjuk topp) och <b>Dynamik</b> (Masteringstyrka, Peak-kontroll,
      Återhämtning, Punch/Glue, Soft clip, Lim). Följ flikarna från vänster – bas först, dynamik sist. 0 är alltid orört: reglagen ligger ovanpå
      presetens värden och rör inte EQ-fadrarna i de andra blocken (klangreglagen får ett eget EQ som syns i grafen). Brytaren vid Snabb slår av alla nya
      reglage; en prick på fliken visar att något är ändrat där. <b>Snabb följer med när du byter till en inbyggd preset</b> – prova olika presets med samma justeringar (en egen preset du sparat laddar allt den sparades med); <b>Nollställ Snabb</b> tar bort dem. När du ändrat något visas <b>Mina ändringar</b> vid presetvalet: tryck för att höra presetten exakt som den är (<b>Förinställt</b> – dina ändringar pausas, nivån jämnas ut) och tryck igen för tillbaka. Snabb-EQ:ts åtta band kan finjusteras i EQ 2 → Snabb-EQ, och Kompressor/Färg/Limiter visar en rad när Snabb ligger ovanpå dem. <b>Precis-EQ</b> (EQ 2 → Precis) har tio fria band – Klocka, Notch, hyllor, Högpass och Lågpass – och ett dynamiskt läge som bara sänker när området blir starkt. Hitta en vass ton med <b>Leta</b>: S hör bara området runt frekvensen, du drar Frekvens (eller trycker i grafen, som visar låtens fina spektrum) tills det vassa är tydligast, och slår sedan på bandet. <b>Lika nivå vid lyssning:</b> efter varje ändring räknas nivån om i bakgrunden, så att mer komprimering eller limiting inte gör det tystare. Samma sak gäller versionerna i Jämför, Assistentens förslag och Förinställt. Medan det pågår visas "Räknar nivå … %" överst på skärmen – vänta tills den försvinner innan du jämför.
      <b>Match-EQ hör till låten:</b> den ligger kvar när du byter preset, behåller en version, trycker Återställ alla eller tar in en inställning från Live.</p>
      <ul>
        <li><b>S</b> på en del = bara den delen hörs. <b>M/S på ett band</b> = bara bandets frekvenser / utan dem. <b>Δ</b> på S-ljud = hör det som tas bort.
        En gul rad i grafen visar vad du lyssnar på – ✕ avslutar. Allt detta gäller bara lyssningen, aldrig exporten.</li>
        <li><b>Preset ▾</b> i EQ, Kompr., Färg och Limiter byter bara den delen. Varje preset har egna värden i alla block –
          även S-ljud, Mjuk topp, Bredd, Lim, Kick-anslag och Soft clip, som bara finns i Fil.</li>
      </ul>
      <h3>Rendera</h3>
      <p>Allt hörs <b>direkt</b>. Mätare, spektrum och export räknas om när du trycker <b>Rendera</b>. Export kräver färsk rendering.</p>
      <h3>Arbetsflöden</h3>
      <ul>
        <li><b>✨ Auto</b> (startsidan eller bredvid Huvudpreset): appen analyserar låten och mastrar med ett tryck – preset efter stil
        (Auto = Suno-fix), sänker det som sticker ut i klangen (aldrig höjningar), mer de-esser vid hårt 2,5–5 kHz, Mjuk topp vid
        skimmer, bas i mono om basen är bred, mindre tryck om låten redan är pressad, fade om den börjar/slutar tvärt. Överst visas en
        <b>diagnos</b>: behöver låten mastras alls? Suno-låtar är ofta redan en färdig, polerad mix (nivå, toppar och dynamik som färdig
        musik) – då föreslås Varsam, och skillnaden blir liten. Det är normalt. Med en
        referens vald matchas klangen mot den. Du ser vad som gjordes, kan ångra, köra igen eller exportera.
        <b>⚖ Spara och jämför</b> sparar resultatet som en version och öppnar Jämför: kör Auto flera gånger (Varsam, Balanserad,
        Kraftig, olika stilar), spara varje, och växla mellan Original och versionerna i samma nivå – gärna med blindtest.</li>
        <li><b>🪄 Assistent:</b> Låt → Mål → Förslag (Före, A Varsam, B Balanserad, C Kraftig – växla medan låten spelar) → Finjustera → Export.</li>
        <li><b>⚖ Jämför:</b> Original och dina versioner i samma nivå, med loop och <b>blindtest</b>. Behåll den bästa.</li>
        <li><b>💿 Album:</b> flera låtar med samma inställning och nivå.</li>
        <li><b>⤒ Importera inställning / ⤓ Spara inställning</b> (🎵 Låt ▾): spara hela kedjan som en liten fil och läs in den igen – på en
        annan låt eller telefon, eller en inställning någon har tagit fram åt dig. Importen läggs som en version i Jämför, så att du hör den
        mot Original och dina andra versioner i samma nivå.</li>
        <li><b>Skicka till Fil</b> (i Live under ⋯) tar din Live-inställning hit.</li>
      </ul>
      <h3>Exportera</h3>
      <p>24 eller 16 bit, 44,1 eller 48 kHz, med dither. Kontrollen visar om true peak är under taket, om originalet redan är
      klippt och om låten håller i mono.</p>
      <p><b>Filnamn:</b> föreslås som "Låt - Preset 24bit 44k" så att du kan skilja versionerna åt (varm, reggae …) när du lyssnar
      på annat håll. Skriv över det du vill; ogiltiga tecken tas bort och .wav läggs till. <b>Mapp:</b> tryck <b>Välj mapp</b> och
      peka ut en mapp i telefonen (t.ex. Musik/Masters) – den blir standardmapp och filerna sparas direkt dit utan dela-meny.
      <b>Byt mapp</b> väljer en ny, <b>✕</b> tar bort valet. <b>Dela…</b> öppnar Androids dela-meny för just den filen.
      Finns namnet redan lägger Android till (1).</p>
      <p><b>Samma mapp för allt:</b> mappen du väljer används också när du sparar inställningar, presets och referenser – alla
      filer får samma ark med filnamn, <b>Välj mapp</b> och <b>Dela…</b>.</p>
      <h3>Mina inställningar</h3>
      <p>Under <b>🎵 Låt › Spara inställning</b> väljer du <b>Spara i Mina inställningar</b>. Då ligger inställningen (hela kedjan,
      med på/av) överst i listan under <b>Huvudpreset</b>, före de inbyggda, och du byter mellan dina egna med ett tryck – utan att
      öppna filer. 🗑 tar bort. <b>Ändrar du något</b> på en vald inställning står det <b>ändrad</b> vid Huvudpreset och knappen <b>↺</b> (på telefonen: 🎵 Låt ▾ → Återställ ändr.) tar dig tillbaka till den sparade. Den sparade versionen ändras aldrig av dina justeringar – välj den igen (Huvudpreset eller Jämför) så får du exakt den. <b>Stäng</b> i Jämför gör den version du lyssnade på till din arbetskopia, men aldrig över ändringar du redan gjort. Vill du behålla justeringen: Spara inställning (samma namn uppdaterar, nytt namn blir en egen). <b>Importera inställning</b> lägger också in filen i listan – du kan markera <b>flera filer på en gång</b>, då hamnar alla i Mina inställningar och som versioner i Jämför (felaktiga filer pekas ut). Samma sak gäller Importera i Live (presets) och Analys (referenser). <b>Spara som fil…</b> gör en fil du kan
      lägga i en mapp eller skicka.</p>
      <h3>Live och Fil samtidigt</h3>
      <p>Medan Fil spelar pausas Live-mastringen och 🎚️ i rubriken är spärrad (grå) – annars skulle låten mastras två gånger,
      en gång i Fil och en gång av Live-effekten, och låta förvrängd. 🎧 (hörlurskorrigeringen) ligger kvar. Pausar du låten släpps spärren.</p>
      <h3>Autosparning</h3>
      <p>Låten och inställningarna sparas på telefonen och öppnas igen nästa gång – även om appen stängts eller uppdaterats. Har låten
      ändringar frågar appen vid start: <b>Fortsätt där jag var</b> eller <b>↺ Börja om</b> (samma låt, helt orörd, utan att läsa in
      den igen – och <b>↶ Ångra</b> tar tillbaka). Du kan också börja om när som helst under 🎵 Låt ▾. Sparade versioner i Jämför ligger kvar.</p>
      <h3>Varför Fil har fler delar än Live</h3>
      <p>Live använder Androids inbyggda ljudeffekt (In, EQ, kompressor i 4 band, EQ, limiter – inget mer). Fil räknar ljudet själv
      och kan därför ha Match-EQ, kick-anslag, de-esser, mjuk topp, stereobredd, lim, soft clipper och true-peak-limiter. Samma preset
      ger samma riktning men inte exakt samma ljud. Lyssna alltid på den exporterade filen innan du släpper den.</p>`,
  },
  mer: {
    title: 'Mer',
    html: `
      <p>Behörigheter, felsökning och uppdateringar. Överst en överblick (grön = klart, röd = saknas), panelen i mitten och blocken
      <b>Behörigheter → Felsökning → Appen</b> i arket under.</p>
      <ul>
        <li><b>Global session</b> – lägger effekten på allt ljud. Fungerar på din telefon.</li>
        <li><b>Ljudanalys ("mikrofon")</b> – låter appen läsa det som spelas internt för spektrum, analys, jämn volym och
        auto-nivåmatchning. Mikrofonen används aldrig; Android kallar bara behörigheten så.</li>
        <li><b>Notiser</b> – notisen med PÅ/AV.</li>
        <li><b>Batterioptimering</b> – så att Android inte stänger motorn. På Samsung även: Batteri → Gränser för
        bakgrundsanvändning → <i>Appar som aldrig försätts i viloläge</i>.</li>
        <li><b>Installera uppdateringar</b> – ny app-version med ett tryck.</li>
        <li><b>Sessionsdetektering (DUMP)</b> – reserv om global session slutar fungera.</li>
      </ul>
      <h3>Shizuku (bara telefonen)</h3>
      <ol>
        <li>Slå på utvecklaralternativ: Inställningar → Om telefonen → Programvaruinformation → tryck 7 gånger på <i>Build-nummer</i>.</li>
        <li>Installera Shizuku (knappen öppnar Play Butik).</li>
        <li>I Shizuku: <i>Starta via trådlös felsökning</i> och följ guiden (kräver wifi).</li>
        <li>Tryck <b>Bevilja med Shizuku</b> och tillåt Masterlab.</li>
      </ol>
      <h3>Uppdateringar</h3>
      <p>Appen söker vid start. Ändringar i gränssnitt, presets och hjälptexter kommer av sig själva; ändras appens
      inbyggda del visas en banner – tryck Installera.</p>
      <h3>Felsökning</h3>
      <p><b>Kopiera felsökningsrapport</b> och klistra in den i chatten med Claude om något krånglar.</p>`,
  },
};
