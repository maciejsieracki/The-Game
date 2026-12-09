import militaryIllustration from '../assets/events/tech-military.webp';
import { openTechEventCard } from './woodTechCardRoute';
import { mountWoodTechPilot, type MountedWoodTechPilot } from './woodTechPilot';

const imageAlt = 'Sumeryjscy żołnierze stoją w szeregu na placu starożytnego miasta.';
const imageSha256 = 'c1555941dd260af27ce012cf6fdffeb2d5f7c62fe1c9facacdb5eaf1c71d9d9c';

/** WEB-1 #26: presentation only; existing technology and construction gates still apply. */
export function mountMilitaryTechEvent(
  onOpenTree: (() => void) | undefined,
  onClose: () => void,
): MountedWoodTechPilot {
  return mountWoodTechPilot({
    eventId: '26',
    title: 'Twoja cywilizacja poznaje wojskowość',
    historyText: 'Na mozaice zwanej Sztandarem z Ur sumeryjscy żołnierze maszerują w szeregu. Noszą podobne hełmy i płaszcze.',
    summaryText: 'Możesz teraz budować Koszary. Spełniają miejski warunek rekrutacji jednostek epoki brązu i żelaza. Wojskowość to też warunek budowy Fortu na kwalifikującym się polu.',
    fullImpact: [
      {
        heading: 'Koszary w mieście',
        paragraphs: [
          'Zbuduj Koszary w mieście, w którym chcesz rekrutować jednostki z epoki brązu lub żelaza. Koszary spełniają jeden z warunków rekrutacji. Nadal potrzebujesz odpowiednich technologii i zasobów.',
          'Samo odkrycie nie stawia Koszar ani nie daje Ci nowych oddziałów. Po wybudowaniu Koszary dodają miastu Pracy.',
          'Oddział przechodzi szkolenie, gdy zostaje wyrekrutowany w mieście z Koszarami albo gdy wejdzie do własnego miasta z Koszarami. W bitwie rozgrywanej na planszy same Koszary dają +20 pkt proc. do ataku, obrony, ataku dystansowego, maksymalnych punktów życia i szarży. Szkolenie nie leczy ani nie wzmacnia pancerza. Tryb Auto nie dolicza tej premii do Mocy. Oddział zachowuje najwyższą uzyskaną premię, a ponowne wejście do tego samego miasta jej nie sumuje.',
        ],
      },
      {
        heading: 'Fort w terenie',
        paragraphs: [
          'Po zbadaniu Wojskowości sprawdź w panelu budowy, które pola lądowe nadają się pod Fort i ile Pracy potrzebujesz.',
          'To ulepszenie pola, nie miejska Cytadela. Fort wzmacnia obronę jednostek obozujących na jego polu, ale nie daje dodatkowych plonów. Aktywny Fort obejmuje zasięgiem do pięciu pól od swojego położenia. Fort, który przegrał spór o teren i jest nieaktywny, nie obejmuje terytorium.',
        ],
      },
    ],
    gameText: '',
    imageUrl: militaryIllustration,
    imageAlt,
    imageSha256,
    onOpenTechnology: ({ onDismiss }) => {
      openTechEventCard({
        techName: 'Wojskowość', expectedId: 'wojskowosc', label: 'Wojskowość',
        imageUrl: militaryIllustration, imageAlt, imageSha256, onDismiss,
      });
    },
    onOpenTree,
    onClose,
  });
}
