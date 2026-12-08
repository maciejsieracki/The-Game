import sailingIllustration from '../assets/events/tech-sailing.webp';
import { openTechEventCard } from './woodTechCardRoute';
import { mountWoodTechPilot, type MountedWoodTechPilot } from './woodTechPilot';

const imageAlt = 'Drewniany statek z epoki brązu przy nabrzeżu.';
const imageSha256 = '57989c625b16381a5a499c67791fc95969ebd808cb54e8bc06eb9292b3001087';

/** WEB-1 #20: completion presentation only; the engine owns every unlock. */
export function mountSailingTechEvent(
  onOpenTree: (() => void) | undefined,
  onClose: () => void,
): MountedWoodTechPilot {
  return mountWoodTechPilot({
    eventId: '20',
    title: 'Twoja cywilizacja opanowuje żeglugę',
    historyText: 'U przylądka Uluburun znaleziono wrak statku z epoki brązu. Wiózł sztaby miedzi i cyny, metali potrzebnych do wyrobu brązu. Takie ładunki pokonywały Morze Śródziemne drogą wodną.',
    summaryText: 'Możesz teraz budować Porty handlowe, rekrutować Galery i zakładać Łodzie rybackie. Twoje jednostki lądowe mogą też zaokrętować się i przeprawiać przez wodę.',
    fullImpact: [
      {
        heading: 'Port handlowy',
        paragraphs: [
          'Zbuduj go w mieście, które ma w zasięgu wybrzeże morskie lub rzekę. Po ukończeniu budowy port zwiększy dochód miasta i doda mu Pracy. Port zużywa Ceramikę na utrzymanie i nie pojawia się automatycznie po odkryciu.',
          'Aby połączyć dwa miasta morskim szlakiem handlowym, potrzebujesz portu w obu miastach. Nadal obowiązują pozostałe warunki handlu, w tym odkrycie Wymiany.',
        ],
      },
      {
        heading: 'Galera i przeprawa',
        paragraphs: [
          'Galery możesz rekrutować w epoce brązu lub żelaza w mieście z dostępem do morza albo rzeki. Miasto potrzebuje Koszar, a rekrutacja zużywa zasoby, w tym Brąz. Galera jest jednostką morską, nie ulepszeniem pola.',
          'Jednostki lądowe mogą wejść na wodę bez rekrutowania Galery. Zaokrętowane nie mogą atakować i bronią się słabiej. Po zejściu na ląd wracają do zwykłego działania.',
        ],
      },
      {
        heading: 'Łodzie rybackie',
        paragraphs: [
          'To ulepszenie pola, nie jednostka do rekrutacji. Budujesz je na kwalifikującym się polu wodnym w swoim terytorium, aby zwiększyć plon tego pola, w tym Żywność. Nie otrzymujesz gotowych łodzi wraz z odkryciem.',
        ],
      },
    ],
    gameText: '',
    imageUrl: sailingIllustration,
    imageAlt,
    onOpenTechnology: ({ onDismiss }) => {
      openTechEventCard({
        techName: 'Żegluga', expectedId: 'zegluga', label: 'Żegluga',
        imageUrl: sailingIllustration, imageAlt, imageSha256, onDismiss,
      });
    },
    onOpenTree,
    onClose,
  });
}
