import constructionIllustration from '../assets/events/tech-construction.webp';
import { openTechEventCard } from './woodTechCardRoute';
import { mountWoodTechPilot, type MountedWoodTechPilot } from './woodTechPilot';

const imageSha256 = '1bb2aa516e6215428743a9a344c70ef914353d58eae50960583d8e1b050bdaa3';
const imageAlt = 'Budowniczowie układają gliniane cegły w murze nad kanałem w mezopotamskim mieście.';

/** WEB-1/24: presentation for an existing completed technology. */
export function mountConstructionTechEvent(
  onOpenTree: (() => void) | undefined,
  onClose: () => void,
): MountedWoodTechPilot {
  return mountWoodTechPilot({
    eventId: '24',
    title: 'Twoja cywilizacja poznaje budownictwo',
    historyText: 'W mezopotamskim Uruk z glinianych cegieł wznoszono monumentalne budowle. Z czasem miasto otoczył potężny mur.',
    summaryText: 'Możesz teraz budować Mury ceglane, żeby wzmocnić obronę miasta. W mieście, w którym stoi już Studnia, możesz też wznieść Akwedukt i podnieść limit ludności.',
    fullImpact: [
      {
        heading: 'Mury ceglane',
        paragraphs: [
          'Mury wzmacniają obronę miasta po ukończeniu budowy. Jeśli masz już Palisadę lub Mury kamienne, Mury ceglane je zastąpią; premie tych obwarowań się nie sumują.',
          'Zabezpiecz potrzebne materiały, w tym cegły, i wybierz Mury ceglane w kolejce budowy miasta. Odkrycie nie stawia ich automatycznie.',
        ],
      },
      {
        heading: 'Akwedukt',
        paragraphs: [
          'Najpierw wybuduj Studnię w tym samym mieście. Gotowy Akwedukt poprawia zdrowie i zadowolenie oraz podnosi limit ludności, ale nie dodaje mieszkańców od razu.',
          'Do budowy potrzebujesz między innymi cegieł, a Akwedukt zużywa Ceramikę na utrzymanie. Na karcie budynku znajdziesz wymagania i koszty.',
        ],
      },
    ],
    gameText: '',
    imageUrl: constructionIllustration,
    imageAlt,
    imageSha256,
    onOpenTechnology: ({ onDismiss }) => {
      openTechEventCard({
        techName: 'Budownictwo', expectedId: 'budownictwo', label: 'Budownictwo',
        imageUrl: constructionIllustration, imageAlt, imageSha256, onDismiss,
      });
    },
    onOpenTree,
    onClose,
  });
}
