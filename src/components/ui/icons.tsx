'use client';

/**
 * Reusable Atlaskit icon adapters.
 * Import icons from here — never from lucide or hand-carved SVG.
 */
import React from 'react';
import AddIcon from '@atlaskit/icon/core/add';
import AiSparkleIcon from '@atlaskit/icon/core/ai-sparkle';
import ArrowDownRightIcon from '@atlaskit/icon/core/arrow-down-right';
import ArrowLeftIcon from '@atlaskit/icon/core/arrow-left';
import ArrowRightIcon from '@atlaskit/icon/core/arrow-right';
import ArrowUpRightIcon from '@atlaskit/icon/core/arrow-up-right';
import CalendarIcon from '@atlaskit/icon/core/calendar';
import CardIcon from '@atlaskit/icon/core/card';
import CashIcon from '@atlaskit/icon/core/cash';
import ChartBarIcon from '@atlaskit/icon/core/chart-bar';
import ChartTrendDownIcon from '@atlaskit/icon/core/chart-trend-down';
import ChartTrendUpIcon from '@atlaskit/icon/core/chart-trend-up';
import CheckboxCheckedIcon from '@atlaskit/icon/core/checkbox-checked';
import CheckboxUncheckedIcon from '@atlaskit/icon/core/checkbox-unchecked';
import ChevronDownIcon from '@atlaskit/icon/core/chevron-down';
import ChevronLeftIcon from '@atlaskit/icon/core/chevron-left';
import ChevronRightIcon from '@atlaskit/icon/core/chevron-right';
import ClockIcon from '@atlaskit/icon/core/clock';
import CommentIcon from '@atlaskit/icon/core/comment';
import CreditCardIcon from '@atlaskit/icon/core/credit-card';
import CrossIcon from '@atlaskit/icon/core/cross';
import CustomizeIcon from '@atlaskit/icon/core/customize';
import DashboardIcon from '@atlaskit/icon/core/dashboard';
import DeleteIcon from '@atlaskit/icon/core/delete';
import DeviceMobileIcon from '@atlaskit/icon/core/device-mobile';
import DownloadIcon from '@atlaskit/icon/core/download';
import EditIcon from '@atlaskit/icon/core/edit';
import EmailIcon from '@atlaskit/icon/core/email';
import EyeOpenIcon from '@atlaskit/icon/core/eye-open';
import EyeOpenStrikethroughIcon from '@atlaskit/icon/core/eye-open-strikethrough';
import FileIcon from '@atlaskit/icon/core/file';
import FilterIcon from '@atlaskit/icon/core/filter';
import GridIcon from '@atlaskit/icon/core/grid';
import InformationIcon from '@atlaskit/icon/core/information';
import LinkIcon from '@atlaskit/icon/core/link';
import LinkExternalIcon from '@atlaskit/icon/core/link-external';
import LocationIcon from '@atlaskit/icon/core/location';
import LockLockedIcon from '@atlaskit/icon/core/lock-locked';
import LogOutIcon from '@atlaskit/icon/core/log-out';
import MenuIcon from '@atlaskit/icon/core/menu';
import OfficeBuildingIcon from '@atlaskit/icon/core/office-building';
import PeopleGroupIcon from '@atlaskit/icon/core/people-group';
import PersonIcon from '@atlaskit/icon/core/person';
import PersonAddIcon from '@atlaskit/icon/core/person-add';
import PhoneIcon from '@atlaskit/icon/core/phone';
import QuestionCircleIcon from '@atlaskit/icon/core/question-circle';
import RefreshIcon from '@atlaskit/icon/core/refresh';
import SearchIcon from '@atlaskit/icon/core/search';
import SendIcon from '@atlaskit/icon/core/send';
import SettingsIcon from '@atlaskit/icon/core/settings';
import ShieldIcon from '@atlaskit/icon/core/shield';
import StarStarredIcon from '@atlaskit/icon/core/star-starred';
import StatusErrorIcon from '@atlaskit/icon/core/status-error';
import StatusSuccessIcon from '@atlaskit/icon/core/status-success';
import StatusWarningIcon from '@atlaskit/icon/core/status-warning';
import ThumbsDownIcon from '@atlaskit/icon/core/thumbs-down';
import ThumbsUpIcon from '@atlaskit/icon/core/thumbs-up';
import UploadIcon from '@atlaskit/icon/core/upload';
import VehicleCarIcon from '@atlaskit/icon/core/vehicle-car';
import VideoPauseIcon from '@atlaskit/icon/core/video-pause';
import VideoPlayIcon from '@atlaskit/icon/core/video-play';
import WarningIcon from '@atlaskit/icon/core/warning';
import WorkItemsIcon from '@atlaskit/icon/core/work-items';
import ArchiveBoxIcon from '@atlaskit/icon/core/archive-box';
import AutomationIcon from '@atlaskit/icon/core/automation';
import StoryIcon from '@atlaskit/icon/core/story';
import IconNew from '@atlaskit/icon/components/icon-new';

export type IconProps = {
  label?: string;
  className?: string;
  size?: 'small' | 'medium';
  color?: 'currentColor';
};

function resolveSize(className?: string, size?: 'small' | 'medium') {
  if (size) return size;
  if (className && /(?:^|\s)(?:w|h)-(?:3|3\.5)(?:\s|$)/.test(className)) return 'small' as const;
  return 'medium' as const;
}

function wrap(Icon: React.ComponentType<any>) {
  function WrappedIcon({ label = '', className, size, color = 'currentColor' }: IconProps) {
    return (
      <span className={className} style={{ display: 'inline-flex', lineHeight: 0, flexShrink: 0 }}>
        <Icon label={label} size={resolveSize(className, size)} color={color} />
      </span>
    );
  }
  WrappedIcon.displayName = (Icon as any).displayName || 'AtlaskitIcon';
  return WrappedIcon;
}

// Named to match previous lucide call-sites so pages stay readable.
export const Activity = wrap(ChartBarIcon);
export const AlertCircle = wrap(StatusErrorIcon);
export const AlertTriangle = wrap(StatusWarningIcon);
export const ArrowDownRight = wrap(ArrowDownRightIcon);
export const ArrowLeft = wrap(ArrowLeftIcon);
export const ArrowRight = wrap(ArrowRightIcon);
export const ArrowUpRight = wrap(ArrowUpRightIcon);
export const BarChart3 = wrap(ChartBarIcon);
export const Building = wrap(OfficeBuildingIcon);
export const Building2 = wrap(OfficeBuildingIcon);
export const Calendar = wrap(CalendarIcon);
export const Check = wrap(StatusSuccessIcon);
export const CheckCircle = wrap(StatusSuccessIcon);
export const CheckCircle2 = wrap(StatusSuccessIcon);
export const CheckSquare = wrap(CheckboxCheckedIcon);
export const ChevronDown = wrap(ChevronDownIcon);
export const ChevronLeft = wrap(ChevronLeftIcon);
export const ChevronRight = wrap(ChevronRightIcon);
export const Clock = wrap(ClockIcon);
export const Coins = wrap(CashIcon);
export const CreditCard = wrap(CreditCardIcon);
export const Download = wrap(DownloadIcon);
export const Edit2 = wrap(EditIcon);
export const ExternalLink = wrap(LinkExternalIcon);
export const Eye = wrap(EyeOpenIcon);
export const EyeOff = wrap(EyeOpenStrikethroughIcon);
export const FileText = wrap(FileIcon);
export const Filter = wrap(FilterIcon);
export const HelpCircle = wrap(QuestionCircleIcon);
export const Info = wrap(InformationIcon);
export const Layers = wrap(StoryIcon);
export const LayoutDashboard = wrap(DashboardIcon);
export const Link2 = wrap(LinkIcon);
export const Lock = wrap(LockLockedIcon);
export const LogOut = wrap(LogOutIcon);
export const Mail = wrap(EmailIcon);
export const MapPin = wrap(LocationIcon);
export const Menu = wrap(MenuIcon);
export const MessageSquare = wrap(CommentIcon);
export const Package = wrap(ArchiveBoxIcon);
export const Pause = wrap(VideoPauseIcon);
export const Phone = wrap(PhoneIcon);
export const Play = wrap(VideoPlayIcon);
export const Plus = wrap(AddIcon);
export const PlusCircle = wrap(AddIcon);
export const QrCode = wrap(GridIcon);
export const RefreshCw = wrap(RefreshIcon);
export const Search = wrap(SearchIcon);
export const Send = wrap(SendIcon);
export const Settings = wrap(SettingsIcon);
export const Shield = wrap(ShieldIcon);
export const ShieldAlert = wrap(WarningIcon);
export const ShieldCheck = wrap(ShieldIcon);
export const Sliders = wrap(CustomizeIcon);
export const Smartphone = wrap(DeviceMobileIcon);
export const Sparkles = wrap(AiSparkleIcon);
export const Square = wrap(CheckboxUncheckedIcon);
export const Star = wrap(StarStarredIcon);
export const ThumbsDown = wrap(ThumbsDownIcon);
export const ThumbsUp = wrap(ThumbsUpIcon);
export const Trash2 = wrap(DeleteIcon);
export const TrendingDown = wrap(ChartTrendDownIcon);
export const TrendingUp = wrap(ChartTrendUpIcon);
export const Truck = wrap(VehicleCarIcon);
export const Upload = wrap(UploadIcon);
export const User = wrap(PersonIcon);
export const UserPlus = wrap(PersonAddIcon);
export const Users = wrap(PeopleGroupIcon);
export const X = wrap(CrossIcon);
export const XCircle = wrap(StatusErrorIcon);
export const Zap = wrap(AutomationIcon);
export const WorkItems = wrap(WorkItemsIcon);
export const Story = wrap(StoryIcon);
export const Card = wrap(CardIcon);

const SunIcon = ({ label = '', size, color }: IconProps) => (
  <IconNew
    name="SunIcon"
    label={label}
    size={size}
    color={color}
    dangerouslySetGlyph={`<path fill="currentcolor" fill-rule="evenodd" d="M8 5.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M4.5 8a3.5 3.5 0 1 1 7 0 3.5 3.5 0 0 1-7 0m3.5-6.25a.75.75 0 0 1 .75.75v1a.75.75 0 0 1-1.5 0v-1A.75.75 0 0 1 8 1.75m0 10.5a.75.75 0 0 1 .75.75v1a.75.75 0 0 1-1.5 0v-1a.75.75 0 0 1 .75-.75M1.75 8a.75.75 0 0 1 .75-.75h1a.75.75 0 0 1 0 1.5h-1A.75.75 0 0 1 1.75 8m10.5 0a.75.75 0 0 1 .75-.75h1a.75.75 0 0 1 0 1.5h-1a.75.75 0 0 1-.75-.75M3.22 3.22a.75.75 0 0 1 1.06 0l.71.71a.75.75 0 1 1-1.06 1.06l-.71-.71a.75.75 0 0 1 0-1.06m7.79 7.79a.75.75 0 0 1 1.06 0l.71.71a.75.75 0 1 1-1.06 1.06l-.71-.71a.75.75 0 0 1 0-1.06m.71-8.85a.75.75 0 0 1 0 1.06l-.71.71a.75.75 0 1 1-1.06-1.06l.71-.71a.75.75 0 0 1 1.06 0M4.28 10.66a.75.75 0 0 1 0 1.06l-.71.71a.75.75 0 1 1-1.06-1.06l.71-.71a.75.75 0 0 1 1.06 0" clip-rule="evenodd"/>`}
  />
);

const MoonIcon = ({ label = '', size, color }: IconProps) => (
  <IconNew
    name="MoonIcon"
    label={label}
    size={size}
    color={color}
    dangerouslySetGlyph={`<path fill="currentcolor" d="M9.35 2.05a.75.75 0 0 1 .28 1.47 5.25 5.25 0 1 0 3.85 8.4.75.75 0 0 1 1.32.7A6.75 6.75 0 1 1 9.35 2.05z"/>`}
  />
);

export const Sun = wrap(SunIcon);
export const Moon = wrap(MoonIcon);
