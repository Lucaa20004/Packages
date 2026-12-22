# Pletl Pack

Pletl Pack is the app Pletl employees use to register packages that travel between cities by van.
It runs on one computer in the office, and you can also open it on phones that use the same Wi-Fi.

It has three screens:

- **Packages**: every package, newest first, with one search box (code, name, phone or city) and a route filter. Tap a package to see its details, call the customer, edit it or delete it.
- **New package**: type where the package goes, pick the route and the start city, then the customer and the price. When you save, you get the package code in large letters.
- **Routes**: the routes your vans drive, with their cities in order. Add, edit, reorder and delete them.

The app is in English, Romanian and German. Use the **EN / RO / DE** buttons at the top. The app remembers your choice.

---

## What you need

Install these once. Each one is free.

| What | Version | Where to get it |
|---|---|---|
| **Java** | 21 or newer | [adoptium.net](https://adoptium.net/): choose "Temurin 21 (LTS)" and run the installer. On Windows, select "Set JAVA_HOME" during installation. |
| **Node.js** | 20 or newer | [nodejs.org](https://nodejs.org/): download the "LTS" version and run the installer. |
| **Git** | any | [git-scm.com](https://git-scm.com/downloads). You only need it to download the project. |

You do **not** need to install a database or Maven. The app brings its own.

To check what is installed, open a terminal and run these commands. On Windows the terminal is **PowerShell** (Start menu → type "PowerShell"). On a Mac it is **Terminal**.

```
java -version
node -v
git --version
```

Each command should print a version number. If you see "not recognized" or "command not found", install that program and **open a new terminal** before you try again.

## Download the project (only once)

```
git clone https://github.com/Lucaa20004/Packages.git
cd Packages
```

## Start the app

In the project folder, run:

```
npm start
```

The **first start takes a few minutes**, because it downloads what the app needs. Later starts take about 15 seconds.
When the app is ready, you will see:

```
  Pletl Pack is ready.

  On this computer:  http://localhost:5173
  On your phone:     http://192.168.1.23:5173  (Wi-Fi)
```

Open **http://localhost:5173** in your browser (Chrome, Edge, Firefox or Safari).

**Keep the terminal window open** while you use the app. If you close it, the app stops.

## Stop the app

Click the terminal window and press **Ctrl + C**. If Windows asks "Terminate batch job (Y/N)?", type `Y` and press Enter.

## Open it on a phone

1. Connect the phone to the **same Wi-Fi** as the computer that runs the app.
2. Start the app on the computer with `npm start`.
3. On the phone, type the address shown after **"On your phone:"**, for example `http://192.168.1.23:5173`. If more than one address is listed, try the one marked *(Wi-Fi)* first.
4. Tip: use "Add to Home screen" in the phone's browser to get an icon for the app.

If the phone cannot open the page:

- **Windows** may have asked "Allow Node.js to communicate on networks?" the first time you started the app. Choose **Allow** for **private networks**. If you missed that question, open *Windows Security → Firewall & network protection → Allow an app through firewall* and tick **Node.js JavaScript Runtime** for *Private* networks.
- Set the computer's Wi-Fi connection to **Private** (Windows: *Settings → Network & internet → Wi-Fi → your network → Private*).
- Some guest or public Wi-Fi networks don't let devices talk to each other. Use the office network instead.
- The computer's address can change when it reconnects to the Wi-Fi. Look at the address printed by `npm start` again.

## Where the data is stored

All packages and routes are saved in one file on the computer that runs the app:

```
backend/data/pletl-pack.mv.db
```

- The data is kept when you stop and start the app.
- **To make a backup**, stop the app and copy that file somewhere safe. To restore a backup, stop the app and put the copy back in the same place.
- To start again with an empty app, stop it and delete the `backend/data` folder. The next start creates a new database with the sample data.
- The file is not uploaded to GitHub (it is listed in `.gitignore`).

## Sample data

On first start the app contains 3 example routes (one goes to München) and 6 example packages. Every example customer has "(sample)" in their name.
To remove all of them, open **Routes** and click **Remove sample data** at the bottom of the page. Your own packages and routes are kept.

## Rules the app follows

- **Package code**: 10 characters, made by the app when you save. It uses capital letters and digits but never 0, O, 1, I or L, so it is easy to read aloud and write by hand. Two packages can never have the same code, and a code never changes.
- **Price**: you can type it with a comma or a dot (`45,50` or `45.50`). The app never calculates the price from the weight. More than 2 decimals is refused rather than guessed.
- **Weight**: optional.
- **Phone numbers**: international formats are fine: `+40 721 123 456`, `0721-123-456` and so on.
- **Cities**: the start and destination must be different cities on the chosen route. Vans drive each route in both directions. City search ignores capitals and accents, and it knows names in other languages: *Munich = München*, *Vienna = Wien = Viena*, *Bucharest = București = Bukarest* and more.
- A route that packages use cannot be deleted. A city that a package starts from or goes to cannot be removed from its route. The app explains this when you try.

## Run the tests

```
npm test
```

This runs the backend tests (Java) and the frontend checks (TypeScript, lint and tests).

## Later: running on a server with PostgreSQL

The database scripts work on both H2 and PostgreSQL. To use PostgreSQL, set these environment variables before you start the backend:

```
SPRING_DATASOURCE_URL=jdbc:postgresql://HOST:5432/pletlpack
SPRING_DATASOURCE_USERNAME=...
SPRING_DATASOURCE_PASSWORD=...
SPRING_FLYWAY_LOCATIONS=classpath:db/migration      # leaves out the sample data
```

There is no login yet, so do not put the app on the internet as it is.
