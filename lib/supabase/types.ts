export type UserRole = "user" | "editor" | "admin";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  bio: string;
  website_url: string;
  twitter_handle: string;
  location: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  created_at: string;
}

export type ContentBlockType =
  | "title"
  | "subtitle"
  | "text"
  | "image"
  | "link";

export interface TitleBlock {
  id: string;
  type: "title";
  content: string;
}

export interface SubtitleBlock {
  id: string;
  type: "subtitle";
  content: string;
}

export interface TextBlock {
  id: string;
  type: "text";
  content: string;
}

export interface ImageBlock {
  id: string;
  type: "image";
  url: string;
  caption: string;
}

export type LinkRelType = "dofollow" | "nofollow" | "sponsored";

export interface LinkBlock {
  id: string;
  type: "link";
  label: string;
  url: string;
  description?: string;
  rel?: LinkRelType;
  openInNewTab?: boolean;
}

export type ContentBlock =
  | TitleBlock
  | SubtitleBlock
  | TextBlock
  | ImageBlock
  | LinkBlock;

export type PostStatus = "draft" | "published";

export interface Post {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  excerpt: string;
  cover_image_url: string | null;
  cover_image_caption: string | null;
  content_blocks: ContentBlock[];
  category: string;
  tags: string[];
  meta_title?: string;
  meta_description?: string;
  meta_keywords?: string[];
  canonical_url?: string;
  og_image_url?: string;
  status: PostStatus;
  reading_time_minutes: number;
  author_id: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PostWithAuthor extends Post {
  author: Pick<
    Profile,
    "id" | "full_name" | "email" | "avatar_url" | "role" | "bio"
  > | null;
}

export type AdPlacement =
  | "header"
  | "inline"
  | "within_post"
  | "sidebar"
  | "footer";

export type AdType = "adsense" | "custom";

export type AdFormat =
  | "auto"
  | "in-article"
  | "fluid"
  | "rectangle"
  | "horizontal"
  | "vertical";

export type AdPageTarget =
  | "all"
  | "home"
  | "posts_list"
  | "post_detail"
  | "pages";

export interface AdSettings {
  id: string;
  adsense_client_id: string;
  auto_ads_enabled: boolean;
  updated_at: string;
}

export interface Ad {
  id: string;
  title: string;
  ad_type: AdType;
  adsense_slot_id: string;
  ad_format: AdFormat;
  image_url: string;
  target_url: string;
  placement: AdPlacement;
  target_pages: AdPageTarget[];
  max_per_page: number;
  insert_after_block: number;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
  updated_at: string;
}


