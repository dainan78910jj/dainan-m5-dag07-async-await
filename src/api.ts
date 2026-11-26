// Dag 7, del 2: Skriv egna async-funktioner. Gör testerna gröna på tests.html.
// Alla funktioner ska vara async och använda await. Använd INTE .then().
import { hamtaMenyFranServer, hamtaRattFranServer } from "./fordrojning";
import type { Ratt, Tillstand } from "./typer";

// 1. Hämta hela menyn (använd hamtaMenyFranServer med 10 ms). Returnerar menyn.
export async function hamtaMeny(): Promise<Ratt[]> {
  const menu = await hamtaMenyFranServer(10);
  return menu;
}

// 2. Hämta namnet på en rätt (hamtaRattFranServer(id, 10)). Okänt id: låt felet följa med (fånga det inte).
export async function hamtaRattNamn(id: number): Promise<string> {
  const dish = await hamtaRattFranServer(id, 10);
  return dish.namn;

  // const dish = await hamtaRattEllerNull(id);
  // return dish?.namn || "";
}

// 3. Som 2, men om något går fel returnerar funktionen null istället för att kasta fel (try/catch).
export async function hamtaRattEllerNull(id: number): Promise<Ratt | null> {
  try {
    const dish = await hamtaRattFranServer(id, 10);
    return dish;
  } catch (error) {
    return null;
  }
}

// 4. Hämta två rätter EFTER varandra (await, sedan await). Returnerar [ratt1, ratt2]. ms är väntetiden per anrop.
export async function hamtaTvaRatterEfterVarandra(
  id1: number,
  id2: number,
  ms: number = 100,
): Promise<Ratt[]> {
  const dish1 = await hamtaRattFranServer(id1, ms);
  const dish2 = await hamtaRattFranServer(id2, ms);
  return [dish1, dish2];
}

// 5. Samma sak, men båda ANROPEN startas samtidigt (Promise.all). Ska gå dubbelt så snabbt.
export async function hamtaTvaRatterParallellt(
  id1: number,
  id2: number,
  ms: number = 100,
): Promise<Ratt[]> {
  const dishes = await Promise.all([
    hamtaRattFranServer(id1, ms),
    hamtaRattFranServer(id2, ms),
  ]);

  return dishes;
}

// Explain why the parallel approach is faster?
// Because it does not do all tasks one by one, multiple tasks can be handled during one time period.

// 6. Försök upp till maxForsok gånger. anropFn är en funktion som returnerar en promise.
//    Lyckas något försök: returnera resultatet. Misslyckas alla: kasta det SISTA felet.
//    Tips: en for-loop med try/catch inuti, och spara det senaste felet i en variabel.
export async function hamtaMedForsok<T>(
  anropFn: () => Promise<T>,
  maxForsok: number,
): Promise<T> {
  let e;

  for (let counter = 0; counter < maxForsok; counter++) {
    try {
      const res = await anropFn();
      return res;
    } catch (error) {
      e = error;
    }
  }

  throw e;
}

// 7. Ge en promise en tidsgräns. Är den inte klar inom ms millisekunder: avvisa med
//    new Error("Tidsgränsen överskreds"). Tips: Promise.race med en promise som avvisas efter ms.
export function medTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  const timer = new Promise<T>((resolve, reject) => {
    setTimeout(() => {
      reject();
    }, ms);
  });

  return (
    Promise.race([promise, timer])
      // .then((value) => {
      //   return value;
      // })
      .catch((error) => {
        throw new Error("Tidsgränsen överskreds");
      })
  );
}

// 8. Tillståndsmaskinen för att ladda något: laddar -> klar / tomt / fel.
//    hamtaFn returnerar en promise med en lista. vidTillstand anropas med ett objekt:
//      { typ: "laddar" }                       först av allt
//      { typ: "klar", ratter: [...] }          om listan har innehåll
//      { typ: "tomt" }                         om listan är tom
//      { typ: "fel", meddelande: "..." }       om hamtaFn misslyckas (felets message)
export async function laddaMeny(
  hamtaFn: () => Promise<Ratt[]>,
  vidTillstand: (tillstand: Tillstand) => void,
): Promise<void> {
  let state: Tillstand = { typ: "laddar" };

  vidTillstand(state);

  const type = state.typ;
  if (type === "laddar") {
    try {
      const res = await hamtaFn();
      if (res.length === 0) {
        state = { typ: "tomt" };
      } else {
        state = { typ: "klar", ratter: res };
      }
    } catch (error) {
      state = {
        typ: "fel",
        meddelande: error instanceof Error ? error.message : "Okänt fel",
      };
    }
  } else {
    state = {
      typ: "fel",
      meddelande: "Fel status",
    };
  }
  vidTillstand(state);
}
