// Kürzel|Land|Hauptstadt; weitere gültige Schreibweisen mit „/“.
export const LAENDER = `DE|Deutschland|Berlin
AT|Österreich|Wien
CH|Schweiz|Bern
FR|Frankreich|Paris
IT|Italien|Rom
ES|Spanien|Madrid
PT|Portugal|Lissabon
NL|Niederlande/Holland|Amsterdam
BE|Belgien|Brüssel
LU|Luxemburg|Luxemburg
DK|Dänemark|Kopenhagen
SE|Schweden|Stockholm
NO|Norwegen|Oslo
FI|Finnland|Helsinki
IS|Island|Reykjavik
IE|Irland|Dublin
GB|Vereinigtes Königreich/Großbritannien/England/UK|London
PL|Polen|Warschau
CZ|Tschechien|Prag
SK|Slowakei|Bratislava
HU|Ungarn|Budapest
SI|Slowenien|Ljubljana/Laibach
HR|Kroatien|Zagreb
BA|Bosnien und Herzegowina/Bosnien|Sarajevo
RS|Serbien|Belgrad
ME|Montenegro|Podgorica
AL|Albanien|Tirana
MK|Nordmazedonien/Mazedonien|Skopje
GR|Griechenland|Athen
BG|Bulgarien|Sofia
RO|Rumänien|Bukarest
MD|Moldau/Moldawien|Chisinau
UA|Ukraine|Kiew/Kyjiw
BY|Belarus/Weißrussland|Minsk
LT|Litauen|Vilnius/Wilna
LV|Lettland|Riga
EE|Estland|Tallinn
RU|Russland|Moskau
TR|Türkei|Ankara
CY|Zypern|Nikosia
MT|Malta|Valletta
US|USA/Vereinigte Staaten/Amerika|Washington/Washington DC
CA|Kanada|Ottawa
MX|Mexiko|Mexiko-Stadt/Mexico City
CU|Kuba|Havanna
JM|Jamaika|Kingston
BR|Brasilien|Brasilia
AR|Argentinien|Buenos Aires
CL|Chile|Santiago de Chile/Santiago
CO|Kolumbien|Bogota
PE|Peru|Lima
EC|Ecuador|Quito
UY|Uruguay|Montevideo
VE|Venezuela|Caracas
EG|Ägypten|Kairo
MA|Marokko|Rabat
TN|Tunesien|Tunis
DZ|Algerien|Algier
KE|Kenia|Nairobi
ET|Äthiopien|Addis Abeba
GH|Ghana|Accra
NG|Nigeria|Abuja
SN|Senegal|Dakar
IQ|Irak|Bagdad
IR|Iran|Teheran
SA|Saudi-Arabien|Riad
AE|Vereinigte Arabische Emirate/VAE|Abu Dhabi
IN|Indien|Neu-Delhi/Delhi
PK|Pakistan|Islamabad
NP|Nepal|Kathmandu
CN|China|Peking
JP|Japan|Tokio/Tokyo
KR|Südkorea|Seoul
KP|Nordkorea|Pjöngjang
MN|Mongolei|Ulan Bator/Ulaanbaatar
TH|Thailand|Bangkok
VN|Vietnam|Hanoi
ID|Indonesien|Jakarta
PH|Philippinen|Manila
AU|Australien|Canberra
NZ|Neuseeland|Wellington`.split("\n").map((z) => {
  const [code, land, stadt] = z.split("|");
  return { flagge: String.fromCodePoint(...[...code].map((c) => c.charCodeAt() + 127397)), land: land.split("/"), stadt: stadt.split("/") };
});
