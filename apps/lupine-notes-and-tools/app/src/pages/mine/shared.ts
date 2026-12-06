import { t } from 'lupine.native.components';
import { ProviderId } from '../../data/providers';

/** the name of a place for the data */
export const placeName = (id: ProviderId) => (id === 'local' ? t('cloud.device', 'This device') : { github: 'GitHub', dropbox: 'Dropbox', gdrive: 'Google Drive' }[id]);

/** the same inside a sentence (this device, GitHub) */
export const placeInText = (id: ProviderId) => (id === 'local' ? t('cloud.thisDevice', 'this device') : placeName(id));

/** a cloud, 24 x 24, strokes (lupine.core/icons has none) */
export const cloud = { cloud: 'M7 19C4.239 19 2 16.761 2 14C2 11.553 3.758 9.517 6.08 9.085C6.948 6.162 9.652 4 12.86 4C16.42 4 19.37 6.66 19.79 10.11C21.07 10.83 22 12.2 22 13.8C22 16.672 19.672 19 16.8 19Z' };

/** the background of the premium banner and icon */
export const banner = 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)';

export const REPO = 'https://github.com/uuware/lupine-notes-and-tools';
