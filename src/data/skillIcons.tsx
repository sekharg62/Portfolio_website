import type { IconType } from 'react-icons';
import {
  SiReact,
  SiNextdotjs,
  SiTypescript,
  SiJavascript,
  SiTailwindcss,
  SiMui,
  SiNodedotjs,
  SiNestjs,
  SiExpress,
  SiPostgresql,
  SiMongodb,
  SiMysql,
  SiSupabase,
  SiGithub,
  SiDocker,
  SiPostman,
  SiPython,
  SiCplusplus,
  SiFlutter,
  SiKotlin,
  SiPosthog,
  SiGoogleanalytics,
  SiGooglesearchconsole,
  SiGoogleplay,
  SiAppstore,
} from 'react-icons/si';
import { FaJava, FaAws } from 'react-icons/fa';
import { TbBrandReactNative } from 'react-icons/tb';
import {
  Users,
  Lightbulb,
  MessageSquare,
  Clock,
  RefreshCw,
  Code2,
  Layers,
  Rocket,
  Search,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { ComponentType } from 'react';

type SkillIconComponent = IconType | ComponentType<{ size?: number; className?: string }>;

export const SKILL_ICON_MAP: Record<string, SkillIconComponent> = {
  'React.js': SiReact,
  'Next.js': SiNextdotjs,
  TypeScript: SiTypescript,
  JavaScript: SiJavascript,
  'Tailwind CSS': SiTailwindcss,
  'Material UI': SiMui,
  'React Native': TbBrandReactNative,
  Zustand: Layers,
  'Node.js': SiNodedotjs,
  'Nest.js': SiNestjs,
  'Express.js': SiExpress,
  PostgreSQL: SiPostgresql,
  MongoDB: SiMongodb,
  MySQL: SiMysql,
  Supabase: SiSupabase,
  'Git & GitHub': SiGithub,
  Docker: SiDocker,
  AWS: FaAws,
  'AWS EC2': FaAws,
  'AWS S3': FaAws,
  'AWS Lambda': FaAws,
  'AWS MediaConvert': FaAws,
  Postman: SiPostman,
  Java: FaJava,
  'C / C++': SiCplusplus,
  Python: SiPython,
  'Team Collaboration': Users,
  'Problem Solving': Lightbulb,
  Communication: MessageSquare,
  'Time Management': Clock,
  Adaptability: RefreshCw,
  'Team Leadership': Users,
  Flutter: SiFlutter,
  Kotlin: SiKotlin,
  PostHog: SiPosthog,
  'Google Analytics': SiGoogleanalytics,
  'Google Search Console': SiGooglesearchconsole,
  'Google Play Console': SiGoogleplay,
  'Apple App Store Connect': SiAppstore,
  TestFlight: SiAppstore,
  'App Release Management': Rocket,
  SEO: Search,
  'ASO (App Store Optimization)': TrendingUp,
  'AI SEO (GEO)': Sparkles,
};

export const DEFAULT_SKILL_ICON = Code2;

export function getSkillIcon(name: string): SkillIconComponent {
  return SKILL_ICON_MAP[name] ?? DEFAULT_SKILL_ICON;
}
