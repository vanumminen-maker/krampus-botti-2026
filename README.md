# Krampusbotti 2026 🎄

Discord-joulukalenteri Krampuksen tyyliin.

## Ominaisuudet

- 🔒 Luukut avautuvat kello **00:00 Helsingin aikaa** (timezone-korjattu!)
- 🔄 **Hot-reload**: Muokkaa `doors.yml` milloin tahansa – muutokset astuvat voimaan välittömästi ilman botin restarttia
- 🙈 Piilotetut luukut (11, 15, 17) eivät näy kalenterissa – lisää sisältö kun olet valmis
- 🗄️ SQLite-tietokanta käyttäjätiedoille
- 🚂 Railway-valmis

## Asennus

```bash
npm install
npm run build
```

## Konfiguraatio

### config.yml
```yaml
token: "${TOKEN}"  # Tai aseta TOKEN ympäristömuuttuja
database:
  file: "krampus.sqlite"
panel:
  embed_title: "Krampuksen Joulukalenteri 2026 🎄"
  embed_description: "Paina alla olevaa nappia..."
  button_label: "Avaa kalenteri"
owners:
  - "DISCORD_USER_ID"
channel_id: "CHANNEL_ID"
```

### Luukkujen muokkaaminen (doors.yml)

Muokkaa `doors.yml` suoraan. **Ei tarvita botin restarttia!**

```yaml
doors:
  - day: 1
    content: "Luukun sisältö tähän"
  
  - day: 11
    hidden: true  # Piilotettu – ei näy kalenterissa
  
  - day: 15
    hidden: true  # Muuta tähän kun sisältö on valmis:
    # content: "Lisää sisältö tähän ja poista hidden: true"
```

## Komennot

| Komento | Kuvaus |
|---------|--------|
| `/kalenteri` tai `/panel` | Luo yhteisen joulukalenterin kanavalle kaikkien käytettäväksi (admin) |
| `/paivita` | Päivittää kanavalla olevan kalenteriviestin napit ja tekstit lennosta (admin) |
| `/reset user @user` | Resetoi yksittäisen käyttäjän avaukset (admin) |
| `/reset all` | Resetoi kaikkien käyttäjien avaukset (admin) |

## Miten yhteinen kalenteri toimii

1. Ylläpitäjä suorittaa komennon `/kalenteri` sillä kanavalla, johon kalenteri halutaan.
2. Botti lähettää kanavalle viestin, jossa on suoraan kaikki 24 luukkupainiketta.
3. Kaikki kanavan jäsenet käyttävät tätä samaa viestiä:
   - Jokainen klikkaa päivän luukkua suoraan kanavalta.
   - Luukun sisältö aukeaa klikkaajalle **yksityisenä (ephemeral)**, jotta sisältö ei spoilaannu muille ja chat ei spämmiinny.
   - Botti muistaa jokaisen käyttäjän avaamat luukut erikseen.
   - Jos käyttäjä klikkaa jo avattua luukkua, botti näyttää sisällön uudelleen.
   - Jos käyttäjä klikkaa tulevaa luukkua, botti ilmoittaa milloin se aukeaa (klo 00:00 Helsingin aikaa).
4. Kalenteriviesti päivittyy automaattisesti joka yö klo 00:00 (lukitut napit muuttuvat aktiivisiksi). Lisäksi ylläpitäjä voi päivittää viestin komennolla `/paivita` milloin tahansa (esim. kun `doors.yml`:ään on lisätty uusia luukkuja).

## Railway-deployaus

1. Lisää `TOKEN` ympäristömuuttuja Railway-projektiin
2. `doors.yml` ja `config.yml` ovat **.gitignoressa** – lisää ne Railway:n file volumeen tai muokkaa suoraan

## Kehitys

```bash
npm run dev  # ts-node kehitysmoodi
```
