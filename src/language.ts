import { usePreview } from './store';

const filipino: Record<string, string> = {
  'Applies while open. iOS controls background vibration.':
    'Kapag bukas ang app lang. Ang iOS ang namamahala sa pag-vibrate sa background.',
  'One more alert after 30 seconds.':
    'Isa pang abiso pagkatapos ng 30 segundo.',
  Home: 'Simula',
  Work: 'Trabaho',
  School: 'Paaralan',
  'Saved Places': 'Mga Paborito',
  'Trip History': 'Mga Biyahe',
  Settings: 'Mga Setting',
  'Choose your stop': 'Piliin ang babaan',
  'Pick a destination and an alert radius.':
    'Pumili ng destinasyon at layo ng abiso.',
  'Works offline with GPS': 'Gumagana ang GPS kahit offline',
  'Measure distance without mobile data.':
    'Alamin ang layo kahit walang mobile data.',
  'Get timely alerts': 'Maabisuhan bago bumaba',
  'Allow notifications to get an alert near your stop.':
    'Payagan ang mga abiso kapag malapit na sa babaan.',
  'Get started': 'Magsimula',
  'Trip alerts': 'Mga abiso sa biyahe',
  'Precise location': 'Eksaktong lokasyon',
  'Live trips use GPS even when the screen is locked. Your route stays private.':
    'Gumagamit ng GPS habang bumibiyahe kahit nakakandado ang screen. Pribado ang ruta mo.',
  Notifications: 'Mga abiso',
  'Allow alerts for your stop. Sound and vibration depend on device settings.':
    'Pahintulutan ang abiso sa babaan. Depende sa telepono ang tunog at pag-vibrate.',
  'Battery saver': 'Pagtitipid ng baterya',
  'Power restrictions can delay alerts. Pause or end the trip to stop tracking.':
    'Maaaring mahuli ang abiso kapag nagtitipid ng baterya. I-pause o tapusin ang biyahe para ihinto ang GPS.',
  'Set commute alarm': 'Magtakda ng alarma',
  'Quick destinations': 'Mga madalas puntahan',
  'Recent trips': 'Mga huling biyahe',
  'View all': 'Tingnan lahat',
  'Your trips will appear here.': 'Dito lalabas ang mga biyahe mo.',
  'Where to?': 'Saan papunta?',
  'Search destinations': 'Maghanap ng destinasyon',
  'Search a landmark or city': 'Maghanap ng lugar o lungsod',
  'Clear input': 'Burahin',
  'Pick on map': 'Pumili sa mapa',
  'Choose a sample pin': 'Pumili ng halimbawang pin',
  'Back to list': 'Bumalik sa listahan',
  'Popular destinations': 'Mga sikat na destinasyon',
  'Recent searches': 'Mga huling hinanap',
  'Search results': 'Mga resulta',
  Clear: 'Burahin',
  'Clear search': 'Burahin ang paghahanap',
  'Try again': 'Subukan muli',
  'Loading destinations…': 'Kinukuha ang mga destinasyon…',
  'Commute alarm': 'Alarma sa biyahe',
  'Alarm radius': 'Layo ng abiso',
  Vibration: 'Pag-vibrate',
  'Repeat alarm': 'Ulitin ang alarma',
  'Start live trip': 'Simulan ang biyahe',
  'Preview trip': 'Subukan ang biyahe',
  'Live trips use background GPS. Preview uses no location.':
    'Tuloy ang GPS habang bumibiyahe. Walang GPS sa pagsubok.',
  Continue: 'Magpatuloy',
  Cancel: 'Kanselahin',
  'Save place': 'I-save ang lugar',
  'Remove from saved': 'Alisin sa paborito',
  'Live trip': 'Kasalukuyang biyahe',
  'Straight-line distance': 'Diretsong layo',
  'GPS accuracy': 'Katumpakan ng GPS',
  'GPS active': 'Aktibo ang GPS',
  'GPS pending': 'Hinihintay ang GPS',
  Paused: 'Naka-pause',
  'Trip paused': 'Naka-pause ang biyahe',
  'Saving trip…': 'Sine-save ang biyahe…',
  'Background alerts on': 'Aktibo ang mga abiso',
  'Low power can delay alerts.':
    'Maaaring maantala ang abiso kapag mahina ang baterya.',
  Pause: 'I-pause',
  Resume: 'Ituloy',
  'End trip': 'Tapusin ang biyahe',
  'Open settings': 'Buksan ang mga setting',
  Retry: 'Subukan muli',
  'Illustrative map': 'Halimbawang mapa',
  'Alert within': 'Abiso sa loob ng',
  'Resume trip?': 'Ituloy ang biyahe?',
  'Resume trip': 'Ituloy ang biyahe',
  'Tracking stopped. Resume to get alerts.':
    'Nahinto ang GPS. Ituloy ang biyahe para makatanggap ng abiso.',
  'Within range': 'Malapit na',
  'Arrival preview': 'Halimbawa ng pagdating',
  "I'm Here": 'Nandito na ako',
  'Remind Me Closer': 'Ipaalala kapag mas malapit',
  'Next reminder at': 'Susunod na abiso sa',
  'Trip preview': 'Pagsubok ng biyahe',
  'Preview paused': 'Naka-pause ang pagsubok',
  'Distance remaining': 'Natitirang layo',
  'End preview': 'Tapusin ang pagsubok',
  'Preview arrival': 'Subukan ang pagdating',
  'Finding your location…': 'Hinahanap ang lokasyon mo…',
  'Allow location access while using ParaPo.':
    'Payagan ang lokasyon habang ginagamit ang ParaPo.',
  'Location access is restricted on this device.':
    'Limitado ang paggamit ng lokasyon sa teleponong ito.',
  'Enable precise location for ParaPo to detect your stop.':
    'I-on ang eksaktong lokasyon para matukoy ang babaan.',
  'Turn on Location Services in device settings.':
    'I-on ang lokasyon sa mga setting ng telepono.',
  'Location unavailable. Check your GPS and try again.':
    'Walang lokasyon. Suriin ang GPS at subukan muli.',
  'Weak GPS signal. Move to an open area for a better reading.':
    'Mahina ang GPS. Lumipat sa mas bukas na lugar.',
  'No recent GPS signal. Waiting for a fresh reading.':
    'Walang bagong signal. Naghihintay ng GPS.',
  'Enable notifications for ParaPo, then retry.':
    'Payagan ang mga abiso ng ParaPo at subukan muli.',
  Language: 'Wika',
  Appearance: 'Hitsura',
  'Dark mode': 'Madilim na tema',
  'Alarm defaults': 'Mga setting ng alarma',
  About: 'Tungkol sa app',
  Privacy: 'Pribasiya',
  'How ParaPo works': 'Paano gumagana ang ParaPo',
  'Settings are saved on this device.':
    'Naka-save sa teleponong ito ang mga setting.',
  'Live trips use GPS and notifications. Repeat sends one more alert after 30 seconds. Sound and vibration follow device settings. Force-stopping the app stops tracking.':
    'GPS at mga abiso ang gamit sa biyahe. Isang beses uulit ang alarma pagkalipas ng 30 segundo. Depende sa telepono ang tunog at pag-vibrate. Hihinto ang GPS kapag sapilitang isinara ang app.',
  'Live trips use precise location in the background. We save the destination and alarm for recovery on this device. Your route and GPS readings are never saved.':
    'Gumagamit ng eksaktong lokasyon kahit nasa background. Naka-save sa telepono ang babaan at alarma para maituloy ang biyahe. Hindi iniimbak ang ruta o mga lokasyon mo.',
  'Go back': 'Bumalik',
  Shortcuts: 'Mga shortcut',
  'Other saved places': 'Iba pang paborito',
  'Find a place': 'Maghanap ng lugar',
  'No saved places yet': 'Wala pang paborito',
  'Tap the bookmark on a destination to save it here.':
    'Pindutin ang bookmark ng lugar para idagdag dito.',
  'No matches found': 'Walang resulta',
  'Try a landmark or city, like Makati.':
    'Subukan ang lugar o lungsod gaya ng Makati.',
  'Can’t load destinations': 'Hindi makuha ang mga destinasyon',
  'Your offline list is unavailable.': 'Hindi mabuksan ang listahan.',
  All: 'Lahat',
  Completed: 'Natapos',
  Cancelled: 'Kinansela',
  Today: 'Ngayon',
  Yesterday: 'Kahapon',
  'Repeat trip': 'Ulitin ang biyahe',
  'Clear trip history': 'Burahin ang mga biyahe',
  'Clear trip history?': 'Burahin ang mga biyahe?',
  'Clear history': 'Burahin lahat',
  'This removes all completed and cancelled trips from this device.':
    'Mabubura ang lahat ng natapos at kinanselang biyahe sa teleponong ito.',
  Offline: 'Offline',
  'No completed trips yet.': 'Wala pang natapos na biyahe.',
  'No cancelled trips yet.': 'Wala pang kinanselang biyahe.',
  'Open device settings': 'Buksan ang mga setting ng telepono',
  'Check notifications and precise location for ParaPo.':
    'Suriin ang mga abiso at eksaktong lokasyon para sa ParaPo.',
  'Repeat trip to': 'Ulitin ang biyahe papuntang',
  Manage: 'Pamahalaan',
  Demo: 'Halimbawa',
  'Offline maps': 'Mga offline na mapa',
  'GPS alerts work without map downloads.':
    'Gumagana ang mga abiso ng GPS kahit walang na-download na mapa.',
  'Included · major roads and parks': 'Kasama · pangunahing kalsada at parke',
  'Available regions': 'Mga puwedeng i-download',
  'Saved regions': 'Mga naka-save na lugar',
  'Download local streets for the areas around sample stops.':
    'I-download ang mga kalye sa paligid ng mga halimbawang babaan.',
  Download: 'I-download',
  Delete: 'Burahin',
  'Delete offline map?': 'Burahin ang offline na mapa?',
  'Map unavailable': 'Hindi makuha ang mapa',
  'Check your connection and storage, then try again. Your GPS alerts still work.':
    'Suriin ang koneksyon at espasyo sa telepono. Gumagana pa rin ang mga abiso ng GPS.',
  'Use destination': 'Piliin ang babaan',
  'Choose a stop': 'Pumili ng babaan',
  'Zoom in': 'Ilapit',
  'Zoom out': 'Ilayo',
  Recenter: 'Igitna',
  'Current location': 'Lokasyon mo',
  'Map unavailable. You can still choose a stop and use GPS alerts.':
    'Hindi mabuksan ang mapa. Maaari pa ring pumili ng babaan at gumamit ng GPS.',
};
export const translate = (enabled: boolean) => (text: string) =>
  enabled ? filipino[text] ?? text : text;
export function useText() {
  return translate(usePreview(s => s.language === 'fil'));
}
