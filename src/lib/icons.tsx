import type { SVGProps } from "react";
import {
  RiAccountCircleLine,
  RiAddLine,
  RiAlertLine,
  RiArrowDownSLine,
  RiArrowLeftLine,
  RiArrowLeftSLine,
  RiArrowRightLine,
  RiArrowRightSLine,
  RiBarChart2Line,
  RiBookmarkLine,
  RiBroadcastLine,
  RiCalendarLine,
  RiChat3Line,
  RiCheckLine,
  RiCloseLine,
  RiDashboardLine,
  RiDeleteBinLine,
  RiDiscordFill,
  RiDownloadLine,
  RiEditLine,
  RiErrorWarningLine,
  RiExternalLinkLine,
  RiEyeLine,
  RiEyeOffLine,
  RiFileCopyLine,
  RiFingerprintLine,
  RiFlashlightFill,
  RiGift2Line,
  RiGroupLine,
  RiHeartFill,
  RiHome5Line,
  RiImageLine,
  RiInstagramLine,
  RiKey2Line,
  RiLightbulbLine,
  RiLinkM,
  RiListUnordered,
  RiLiveLine,
  RiLoader4Line,
  RiLogoutBoxRLine,
  RiMapPinLine,
  RiMenuLine,
  RiMicLine,
  RiMoonLine,
  RiMoreLine,
  RiMusic2Line,
  RiNewspaperLine,
  RiPauseFill,
  RiPlayFill,
  RiPriceTag3Line,
  RiQuestionLine,
  RiRefreshLine,
  RiRobot2Line,
  RiRssLine,
  RiSearchLine,
  RiSendPlaneLine,
  RiSettings3Line,
  RiShakeHandsLine,
  RiShareLine,
  RiStarLine,
  RiSunLine,
  RiTicket2Line,
  RiTimeLine,
  RiToolsLine,
  RiUserLine,
  RiVolumeDownLine,
  RiVolumeMuteLine,
  RiVolumeUpLine,
  type RemixiconComponentType,
} from "@remixicon/react";

/**
 * Das eine Icon-System fuer VoltFM: Remix Icon (seit 2.12.2026, vorher
 * Font Awesome). Meist die Linien-Variante — sie passt zum Design "Geraet"
 * mit feinen Kanten und Beschriftungen; gefuellt nur, wo ein Symbol wie
 * eine Taste oder ein Leuchten wirkt (Abspielen, Pause, Herz, Blitz) und
 * bei Marken-Logos.
 *
 * Jedes Icon, das VoltFM selbst zeichnet, wird hier exportiert — so bleibt die
 * Auswahl ueberschaubar, und keine Seite importiert Icon-Namen direkt.
 * HeroUI bringt fuer seine eigenen Bedienelemente (Schliessen-Knopf im Drawer,
 * Pfeile in Auswahllisten) eigene SVGs mit; die bleiben, wie sie sind.
 */

/*
 * Die Symbole stehen als Namen in der Tabelle unten, nicht als Komponenten:
 * Ein Name laesst sich wie jeder Text vom Server an Client-Komponenten
 * weiterreichen (Admin-Menue, Befehlspalette), eine Funktion nicht.
 */
const GLYPHS = {
  PlayIcon: RiPlayFill,
  PauseIcon: RiPauseFill,
  VolumeHighIcon: RiVolumeUpLine,
  VolumeLowIcon: RiVolumeDownLine,
  VolumeMuteIcon: RiVolumeMuteLine,
  SearchIcon: RiSearchLine,
  RadioIcon: RiBroadcastLine,
  MusicIcon: RiMusic2Line,
  CalendarIcon: RiCalendarLine,
  NewsIcon: RiNewspaperLine,
  EventsIcon: RiTicket2Line,
  UserIcon: RiUserLine,
  UserCircleIcon: RiAccountCircleLine,
  MenuIcon: RiMenuLine,
  CloseIcon: RiCloseLine,
  ArrowRightIcon: RiArrowRightLine,
  ArrowLeftIcon: RiArrowLeftLine,
  ExternalLinkIcon: RiExternalLinkLine,
  ShareIcon: RiShareLine,
  BookmarkIcon: RiBookmarkLine,
  HeartIcon: RiHeartFill,
  SettingsIcon: RiSettings3Line,
  EditIcon: RiEditLine,
  DeleteIcon: RiDeleteBinLine,
  PlusIcon: RiAddLine,
  CheckIcon: RiCheckLine,
  WarningIcon: RiAlertLine,
  ErrorIcon: RiErrorWarningLine,
  LoadingIcon: RiLoader4Line,
  SunIcon: RiSunLine,
  MoonIcon: RiMoonLine,
  DiscordIcon: RiDiscordFill,
  InstagramIcon: RiInstagramLine,
  PasskeyIcon: RiFingerprintLine,
  LogoutIcon: RiLogoutBoxRLine,
  ClockIcon: RiTimeLine,
  LocationIcon: RiMapPinLine,
  MicIcon: RiMicLine,
  ImageIcon: RiImageLine,
  DashboardIcon: RiDashboardLine,
  TagIcon: RiPriceTag3Line,
  LinkIcon: RiLinkM,
  CopyIcon: RiFileCopyLine,
  SendIcon: RiSendPlaneLine,
  ChevronRightIcon: RiArrowRightSLine,
  ChevronDownIcon: RiArrowDownSLine,
  DownloadIcon: RiDownloadLine,
  CommunityIcon: RiGroupLine,
  BoltIcon: RiFlashlightFill,
  ToolsIcon: RiToolsLine,
  ListIcon: RiListUnordered,
  RetryIcon: RiRefreshLine,
  PartnerIcon: RiShakeHandsLine,
  HomeIcon: RiHome5Line,
  MoreIcon: RiMoreLine,
  IdeaIcon: RiLightbulbLine,
  SpotlightIcon: RiStarLine,
  ChevronLeftIcon: RiArrowLeftSLine,
  ChartIcon: RiBarChart2Line,
  BotIcon: RiRobot2Line,
  StreamIcon: RiLiveLine,
  HelpIcon: RiQuestionLine,
  KeyIcon: RiKey2Line,
  EyeIcon: RiEyeLine,
  EyeOffIcon: RiEyeOffLine,
  RssIcon: RiRssLine,
  GreetingIcon: RiChat3Line,
  GiftIcon: RiGift2Line,
} satisfies Record<string, RemixiconComponentType>;

/** Ein Icon aus der Liste unten (Name bleibt aus der Font-Awesome-Zeit). */
export type IconDefinition = keyof typeof GLYPHS;

type IconProps = Omit<SVGProps<SVGSVGElement>, "ref" | "color" | "width" | "height" | "fill" | "viewBox" | "children"> & {
  icon: IconDefinition;
  /** Dreht das Icon (Ladeanzeige); steht still bei weniger Bewegung. */
  spin?: boolean;
};

/**
 * Thin wrapper so call sites stay declarative and consistent.
 *
 * There is deliberately no size prop: Icons are 1.2em and scale with the
 * inherited font-size, so size them with a Tailwind class (`text-sm`) on the
 * icon or its container. Rein schmueckend, also fuer Screenreader stumm —
 * die Bedeutung traegt der Text oder das aria-label daneben.
 */
export function Icon({ icon, spin = false, className, ...rest }: IconProps) {
  const Glyph = GLYPHS[icon];
  const classes = ["vfm-icon", spin ? "animate-spin motion-reduce:animate-none" : "", className ?? ""]
    .filter(Boolean)
    .join(" ");
  return <Glyph size="1.2em" aria-hidden="true" focusable="false" className={classes} {...rest} />;
}

/* Semantic aliases: pages name the meaning, not the glyph. */
export const PlayIcon: IconDefinition = "PlayIcon";
export const PauseIcon: IconDefinition = "PauseIcon";
export const VolumeHighIcon: IconDefinition = "VolumeHighIcon";
export const VolumeLowIcon: IconDefinition = "VolumeLowIcon";
export const VolumeMuteIcon: IconDefinition = "VolumeMuteIcon";
export const SearchIcon: IconDefinition = "SearchIcon";
export const RadioIcon: IconDefinition = "RadioIcon";
export const MusicIcon: IconDefinition = "MusicIcon";
export const CalendarIcon: IconDefinition = "CalendarIcon";
export const NewsIcon: IconDefinition = "NewsIcon";
export const EventsIcon: IconDefinition = "EventsIcon";
export const UserIcon: IconDefinition = "UserIcon";
export const UserCircleIcon: IconDefinition = "UserCircleIcon";
export const MenuIcon: IconDefinition = "MenuIcon";
export const CloseIcon: IconDefinition = "CloseIcon";
export const ArrowRightIcon: IconDefinition = "ArrowRightIcon";
export const ArrowLeftIcon: IconDefinition = "ArrowLeftIcon";
export const ExternalLinkIcon: IconDefinition = "ExternalLinkIcon";
export const ShareIcon: IconDefinition = "ShareIcon";
export const BookmarkIcon: IconDefinition = "BookmarkIcon";
export const HeartIcon: IconDefinition = "HeartIcon";
export const SettingsIcon: IconDefinition = "SettingsIcon";
export const EditIcon: IconDefinition = "EditIcon";
export const DeleteIcon: IconDefinition = "DeleteIcon";
export const PlusIcon: IconDefinition = "PlusIcon";
export const CheckIcon: IconDefinition = "CheckIcon";
export const WarningIcon: IconDefinition = "WarningIcon";
export const ErrorIcon: IconDefinition = "ErrorIcon";
export const LoadingIcon: IconDefinition = "LoadingIcon";
export const SunIcon: IconDefinition = "SunIcon";
export const MoonIcon: IconDefinition = "MoonIcon";
export const DiscordIcon: IconDefinition = "DiscordIcon";
export const InstagramIcon: IconDefinition = "InstagramIcon";
export const PasskeyIcon: IconDefinition = "PasskeyIcon";
export const LogoutIcon: IconDefinition = "LogoutIcon";
export const ClockIcon: IconDefinition = "ClockIcon";
export const LocationIcon: IconDefinition = "LocationIcon";
export const MicIcon: IconDefinition = "MicIcon";
export const ImageIcon: IconDefinition = "ImageIcon";
export const DashboardIcon: IconDefinition = "DashboardIcon";
export const TagIcon: IconDefinition = "TagIcon";
export const LinkIcon: IconDefinition = "LinkIcon";
export const CopyIcon: IconDefinition = "CopyIcon";
export const SendIcon: IconDefinition = "SendIcon";
export const ChevronRightIcon: IconDefinition = "ChevronRightIcon";
export const ChevronDownIcon: IconDefinition = "ChevronDownIcon";
export const DownloadIcon: IconDefinition = "DownloadIcon";
export const CommunityIcon: IconDefinition = "CommunityIcon";
export const BoltIcon: IconDefinition = "BoltIcon";
export const ToolsIcon: IconDefinition = "ToolsIcon";
export const ListIcon: IconDefinition = "ListIcon";
export const RetryIcon: IconDefinition = "RetryIcon";
export const PartnerIcon: IconDefinition = "PartnerIcon";
export const HomeIcon: IconDefinition = "HomeIcon";
export const MoreIcon: IconDefinition = "MoreIcon";
export const IdeaIcon: IconDefinition = "IdeaIcon";
export const SpotlightIcon: IconDefinition = "SpotlightIcon";
export const ChevronLeftIcon: IconDefinition = "ChevronLeftIcon";
export const ChartIcon: IconDefinition = "ChartIcon";
export const BotIcon: IconDefinition = "BotIcon";
export const StreamIcon: IconDefinition = "StreamIcon";
export const HelpIcon: IconDefinition = "HelpIcon";
export const KeyIcon: IconDefinition = "KeyIcon";
export const EyeIcon: IconDefinition = "EyeIcon";
export const EyeOffIcon: IconDefinition = "EyeOffIcon";
export const RssIcon: IconDefinition = "RssIcon";
export const GreetingIcon: IconDefinition = "GreetingIcon";
export const GiftIcon: IconDefinition = "GiftIcon";
