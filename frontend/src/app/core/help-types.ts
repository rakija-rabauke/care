import { IconName } from '../shared/icon/icon';
import { HelpType } from './mock-data';

export const HELP_TYPES: HelpType[] = ['company', 'escort', 'everyday'];

export const HELP_TYPE_ICON: Record<HelpType, IconName> = {
  company: 'heart',
  escort: 'pin',
  everyday: 'bag',
};
