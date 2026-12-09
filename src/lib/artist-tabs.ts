import type { LucideIcon } from "lucide-react";
import {
  List, Disc3, Music2, Mic, Ticket, FileText, Calendar, MessageCircle,
  UserPlus2, Layers, Image as ImageIcon, Headphones, Mail, Shirt,
  ShoppingBag, Users, Film, Camera, Radio, Bookmark,
} from "lucide-react";
import { BookOpen, DollarSign, Scissors, Building2, Newspaper, PenTool, MapPin } from "lucide-react";

export type ArtistTabKey =
  | "posts" | "album" | "singles" | "shows" | "epk" | "book" | "events" | "talk" | "cv" | "invite"
  | "episodes" | "guests" | "listen" | "contact" | "sponsors" | "clips" | "qa" | "bonus"
  | "studio" | "series" | "gallery"
  | "fashion_line" | "lookbook" | "drops" | "collabs" | "saved" | "tickets"
  | "videos" | "shop" | "reviews"
  | "filmography" | "reel" | "watch" | "screenings" | "awards" | "support" | "patron"
  | "materials" | "installations" | "commissions" | "press"
  | "repertoire" | "writing" | "appearances" | "newsletter" | "books"
  | "exhibitions" | "mixes" | "tracks" | "stories";

export type ArtistTab = { key: ArtistTabKey; label: string; Icon: LucideIcon };

const MUSIC: ArtistTab[] = [
  { key: "posts", label: "Posts", Icon: List },
  { key: "album", label: "Album", Icon: Disc3 },
  { key: "singles", label: "Singles", Icon: Music2 },
  { key: "videos", label: "Videos", Icon: Film },
  { key: "epk", label: "EPK", Icon: FileText },
  { key: "shop", label: "Shop", Icon: ShoppingBag },
  { key: "events", label: "Events", Icon: Calendar },
  { key: "talk", label: "Talk", Icon: MessageCircle },
  { key: "cv", label: "CV/Bio", Icon: FileText },
  { key: "invite", label: "Invite", Icon: UserPlus2 },
];

const DJ: ArtistTab[] = [
  { key: "posts", label: "Posts", Icon: List },
  { key: "mixes", label: "Mixes", Icon: Headphones },
  { key: "tracks", label: "Tracks", Icon: Music2 },
  { key: "videos", label: "Videos", Icon: Film },
  { key: "epk", label: "EPK", Icon: FileText },
  { key: "shop", label: "Shop", Icon: ShoppingBag },
  { key: "saved", label: "Saved", Icon: Bookmark },
  { key: "events", label: "Events", Icon: Calendar },
  { key: "talk", label: "Talk", Icon: MessageCircle },
  { key: "contact", label: "Contact", Icon: Mail },
  { key: "cv", label: "CV/Bio", Icon: FileText },
  { key: "invite", label: "Invite", Icon: UserPlus2 },
];

const VIDEO: ArtistTab[] = [
  { key: "posts", label: "Posts", Icon: List },
  { key: "cv", label: "CV/Bio", Icon: FileText },
  { key: "reel", label: "Reel", Icon: Radio },
  { key: "watch", label: "Watch", Icon: Camera },
  { key: "shop", label: "Shop", Icon: ShoppingBag },
  { key: "events", label: "Events", Icon: Calendar },
  { key: "support", label: "Support", Icon: UserPlus2 },
  { key: "talk", label: "Talk", Icon: MessageCircle },
  { key: "contact", label: "Contact", Icon: Mail },
  { key: "invite", label: "Invite", Icon: UserPlus2 },
];

const PODCAST: ArtistTab[] = [
  { key: "posts", label: "Posts", Icon: List },
  { key: "cv", label: "CV/Bio", Icon: FileText },
  { key: "episodes", label: "Episodes", Icon: Mic },
  { key: "guests", label: "Guests", Icon: Users },
  { key: "sponsors", label: "Sponsors", Icon: DollarSign },
  { key: "clips", label: "Clips", Icon: Scissors },
  { key: "shop", label: "Shop", Icon: ShoppingBag },
  { key: "saved", label: "Saved", Icon: Bookmark },
  { key: "events", label: "Events", Icon: Calendar },
  { key: "contact", label: "Contact", Icon: Mail },
  { key: "invite", label: "Invite", Icon: UserPlus2 },
];

const STUDIO: ArtistTab[] = [
  { key: "posts", label: "Posts", Icon: List },
  { key: "cv", label: "Bio/CV", Icon: FileText },
  { key: "gallery", label: "Portfolio", Icon: ImageIcon },
  { key: "exhibitions", label: "Exhibitions", Icon: Building2 },
  { key: "shop", label: "Shop", Icon: ShoppingBag },
  { key: "contact", label: "Contact", Icon: Mail },
  { key: "press", label: "Press", Icon: Newspaper },
  { key: "events", label: "Events", Icon: Calendar },
  { key: "talk", label: "Talk", Icon: MessageCircle },
  { key: "invite", label: "Invite", Icon: UserPlus2 },
];

const PHOTO: ArtistTab[] = [
  { key: "posts", label: "Posts", Icon: List },
  { key: "cv", label: "CV/Bio", Icon: FileText },
  { key: "gallery", label: "Portfolio", Icon: ImageIcon },
  { key: "shop", label: "Shop", Icon: ShoppingBag },
  { key: "saved", label: "Saved", Icon: Bookmark },
  { key: "events", label: "Events", Icon: Calendar },
  { key: "talk", label: "Talk", Icon: MessageCircle },
  { key: "contact", label: "Contact", Icon: Mail },
  { key: "invite", label: "Invite", Icon: UserPlus2 },
];

const MIXED: ArtistTab[] = [
  { key: "posts", label: "Posts", Icon: List },
  { key: "cv", label: "CV/Bio", Icon: FileText },
  { key: "gallery", label: "Portfolio", Icon: ImageIcon },
  { key: "exhibitions", label: "Exhibitions", Icon: Building2 },
  { key: "shop", label: "Shop", Icon: ShoppingBag },
  { key: "press", label: "Press", Icon: Newspaper },
  { key: "events", label: "Events", Icon: Calendar },
  { key: "talk", label: "Talk", Icon: MessageCircle },
  { key: "contact", label: "Contact", Icon: Mail },
  { key: "invite", label: "Invite", Icon: UserPlus2 },
];

const PERFORMANCE: ArtistTab[] = [
  { key: "posts", label: "Posts", Icon: List },
  { key: "cv", label: "CV/Bio", Icon: FileText },
  { key: "reel", label: "Reels", Icon: Radio },
  { key: "shop", label: "Shop", Icon: ShoppingBag },
  { key: "saved", label: "Saved", Icon: Bookmark },
  { key: "events", label: "Events", Icon: Calendar },
  { key: "talk", label: "Talk", Icon: MessageCircle },
  { key: "contact", label: "Contact", Icon: Mail },
  { key: "invite", label: "Invite", Icon: UserPlus2 },
];

const LITERARY: ArtistTab[] = [
  { key: "posts", label: "Posts", Icon: List },
  { key: "cv", label: "CV/Bio", Icon: FileText },
  { key: "writing", label: "Writing", Icon: PenTool },
  { key: "shop", label: "Shop", Icon: ShoppingBag },
  { key: "press", label: "Press", Icon: Newspaper },
  { key: "saved", label: "Saved", Icon: Bookmark },
  { key: "events", label: "Events", Icon: Calendar },
  { key: "talk", label: "Talk", Icon: MessageCircle },
  { key: "contact", label: "Contact", Icon: Mail },
  { key: "invite", label: "Invite", Icon: UserPlus2 },
];

const FASHION: ArtistTab[] = [
  { key: "posts", label: "Posts", Icon: List },
  { key: "cv", label: "CV/Bio", Icon: FileText },
  { key: "fashion_line", label: "Lookbook", Icon: Layers },
  { key: "shop", label: "Shop", Icon: ShoppingBag },
  { key: "saved", label: "Saved", Icon: Bookmark },
  { key: "events", label: "Events", Icon: Calendar },
  { key: "talk", label: "Talk", Icon: MessageCircle },
  { key: "contact", label: "Contact", Icon: Mail },
  { key: "invite", label: "Invite", Icon: UserPlus2 },
];

const DEFAULT_TABS: ArtistTab[] = [
  { key: "posts", label: "Posts", Icon: List },
  { key: "gallery", label: "Gallery", Icon: ImageIcon },
  { key: "shop", label: "Shop", Icon: ShoppingBag },
  { key: "events", label: "Events", Icon: Calendar },
  { key: "cv", label: "CV/Bio", Icon: FileText },
  { key: "invite", label: "Invite", Icon: UserPlus2 },
];

const RESIDENT_TABS: ArtistTab[] = [
  { key: "posts", label: "Posts", Icon: List },
  { key: "events", label: "Events", Icon: Calendar },
  { key: "talk", label: "Talk", Icon: MessageCircle },
  { key: "contact", label: "Contact", Icon: Mail },
  { key: "cv", label: "CV/Bio", Icon: FileText },
  { key: "invite", label: "Invite", Icon: UserPlus2 },
  { key: "saved", label: "Saved", Icon: ShoppingBag },
  { key: "tickets", label: "My Tickets", Icon: Ticket },
];

// Marker icons reserved for future domain-specific rendering.
void ImageIcon;

function norm(s?: string | null) {
  return (s ?? "").toLowerCase().trim();
}

const PATRON: ArtistTab = { key: "patron", label: "Patron", Icon: UserPlus2 };
const STORIES: ArtistTab = { key: "stories", label: "Stories", Icon: BookOpen };

function withPatron(tabs: ArtistTab[]): ArtistTab[] {
  const withoutDuplicateSupport = tabs.filter((tab) => tab.key !== "support" && tab.key !== "patron" && tab.key !== "stories");
  const inviteIndex = withoutDuplicateSupport.findIndex((tab) => tab.key === "invite");
  const insertAt = inviteIndex < 0 ? withoutDuplicateSupport.length : inviteIndex;
  return [
    ...withoutDuplicateSupport.slice(0, insertAt),
    STORIES,
    PATRON,
    ...withoutDuplicateSupport.slice(insertAt),
  ];
}

export function tabsForArtist(category?: string | null, role?: string | null): ArtistTab[] {
  const c = norm(category);
  const r = norm(role);
  const hay = `${c} ${r}`;
  if (/podcast/.test(hay)) return withPatron(PODCAST);
  if (/videograph|filmmak|film\b|\bvideo\b/.test(hay)) return withPatron(VIDEO);
  if (/\bdj\b/.test(hay)) return withPatron(DJ);
  if (/music|musician|producer/.test(hay)) return withPatron(MUSIC);
  if (/fashion/.test(hay)) return withPatron(FASHION);
  if (/literary|poet|writer/.test(hay)) return withPatron(LITERARY);
  if (/performance|dancer/.test(hay)) return withPatron(PERFORMANCE);
  if (/mixed media/.test(hay)) return withPatron(MIXED);
  if (/photograph/.test(hay)) return withPatron(PHOTO);
  if (/visual art|muralist|artist|painter|sculpt|illustrat|designer|creative/.test(hay))
    return withPatron(STUDIO);
  // Any artist role falls back to the full studio tab set.
  if (/artist/.test(hay)) return withPatron(STUDIO);
  return withPatron(DEFAULT_TABS);
}

export function isArtistProfile(category?: string | null, role?: string | null): boolean {
  const hay = `${norm(category)} ${norm(role)}`;
  if (/resident|visitor/.test(hay) && !/artist|music|dj|producer|podcast|fashion|photograph|videograph|film|video|visual art|muralist|painter|sculpt|illustrat|designer|writer|poet|dancer|performance|mixed media|literary/.test(hay)) {
    return false;
  }
  return /artist|music|musician|dj|producer|podcast|fashion|mixed media|performance|photograph|videograph|film|video|visual art|literary|poet|writer|dancer|muralist|painter|sculpt|illustrat|designer|creative/.test(hay);
}

export function tabsForProfile(category?: string | null, role?: string | null): ArtistTab[] {
  void category;
  void role;
  return RESIDENT_TABS;
}

export function bannerLabelForArtist(category?: string | null, role?: string | null): string | null {
  const hay = `${norm(category)} ${norm(role)}`;
  if (/podcast/.test(hay)) return "Podcaster";
  if (/music|musician/.test(hay)) return "Music";
  if (/dj/.test(hay)) return "DJ";
  if (/producer/.test(hay)) return "Producer";
  if (/fashion/.test(hay)) return "Fashion";
  if (/mixed media/.test(hay)) return "Mixed Media";
  if (/performance|dancer/.test(hay)) return "Performance";
  if (/photograph/.test(hay)) return "Photography";
  if (/videograph|filmmak|film\b|\bvideo\b/.test(hay)) return "Video";
  if (/visual art|muralist/.test(hay)) return "Visual Art";
  if (/literary|poet|writer/.test(hay)) return "Literary";
  if (/resident/.test(hay)) return "Resident";
  if (/visitor/.test(hay)) return "Visitor";
  return null;
}