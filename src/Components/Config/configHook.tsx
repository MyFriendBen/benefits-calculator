import { useContext, useEffect, useState } from 'react';
import { Context } from '../Wrapper/Wrapper';
import { configEndpoint, header } from '../../apiCalls';
import { ConfigApiResponse, ConfigValue, FeatureFlags } from '../../Types/Config';
import { Config } from '../../Types/Config';
import { FormattedMessage } from 'react-intl';
import { Language } from '../../Assets/languageOptions';
import { Icon } from '../Icon/Icon';

const FALLBACK_FOOTER_URLS = {
  privacy_policy: 'https://www.myfriendben.org/privacy-policy/',
  consent_to_contact: 'https://www.myfriendben.org/terms-and-conditions/',
};

export const OPTION_CARD_ICON_MAP: Record<string, string> = {
  // Health Insurance
  None: 'ban',
  Employer: 'briefcase',
  PrivateInsurance: 'circle-user-round',
  Medicaid: 'heart-pulse',
  Medicare: 'stethoscope',
  Chp: 'baby',
  Family_planning: 'heart-handshake',
  VA: 'shield-plus',
  // Conditions
  Student: 'graduation-cap',
  Pregnant: 'sprout',
  BlindOrVisuallyImpaired: 'glasses',
  Disabled: 'accessibility',
  LongTermDisability: 'calendar-clock',
  FosterCare: 'house-heart',
  // Acute needs
  Food: 'apple',
  Baby_supplies: 'baby',
  Housing: 'house',
  Homeless_services: 'bed-double',
  Support: 'messages-square',
  Child_development: 'shapes',
  Job_resources: 'briefcase-business',
  Dental_care: 'smile',
  Health_care: 'hospital',
  Legal_services: 'scale',
  Savings: 'piggy-bank',
  Transportation: 'bus-front',
  Medical_expenses_and_debt: 'heart-plus',
  Drug_alcohol_use: 'life-buoy',
  Reentry_resources: 'door-open',
  Military: 'shield',
  Aging: 'tree-deciduous',
  Youth_development: 'shapes',
  // Energy calculator utility bills
  Heating: 'flame',
  Cooling: 'air-vent',
  Electricity: 'lightbulb',
};

type Item = {
  _label: string;
  _default_message: string;
};

type IconItem = {
  _classname: string;
  _icon: string;
};

// The energy calculator's icons keep their config-driven _classname.
export const ENERGY_CALCULATOR_ICON_MAP: Record<string, string> = {
  SurvivingSpouse: 'user-round',
  Wheelchair: 'accessibility',
  HeartRate: 'square-activity',
};

// Transforms objects with icon key to return a Lucide Icon component. Every `_icon` name a white
// label config uses must be in one of the two maps: apiServedLists.test.ts pins them to the API's.
function transformItemIcon(item: unknown): any {
  const icon = item as IconItem;

  const energyCalculatorIcon = ENERGY_CALCULATOR_ICON_MAP[icon._icon];
  if (energyCalculatorIcon !== undefined) {
    return <Icon name={energyCalculatorIcon} className={icon._classname} />;
  }

  const lucideName = OPTION_CARD_ICON_MAP[icon._icon] ?? 'circle-dot';
  return <Icon name={lucideName} className="option-card-lucide-icon" />;
}

// Recursively transform any object that has _label && _default_message as keys into a FormattedMessage
// and convert icon object into ReactComponent
function transformItem(item: unknown): any {
  if (typeof item !== 'object' || item === null) return item;

  if (item.hasOwnProperty('_label') && item.hasOwnProperty('_default_message')) {
    const { _label, _default_message } = item as Item;
    return <FormattedMessage id={_label} defaultMessage={_default_message} />;
  }

  if (item.hasOwnProperty('_icon') && item.hasOwnProperty('_classname')) {
    const iconItem = transformItemIcon(item);

    return iconItem;
  }

  if (Array.isArray(item)) {
    const array: ConfigValue[] = [];

    for (const value of item) {
      array.push(transformItem(value));
    }

    return array;
  }

  const config: Config = {};
  for (const key in item) {
    if (item.hasOwnProperty(key)) {
      config[key] = transformItem((item as any)[key]);
    }
  }

  return config;
}

function transformConfigData(configData: ConfigApiResponse[]): Config {
  const transformedConfig: Config = {};

  configData.forEach((item) => {
    const { name, data } = item;
    const configOptions = data;

    transformedConfig[name] = transformItem(configOptions);
  });

  const mergedFlags: FeatureFlags = {};
  for (const item of configData) {
    if (item.feature_flags) {
      // Warn in development if a flag is being overridden
      if (process.env.NODE_ENV === 'development') {
        for (const [key, value] of Object.entries(item.feature_flags)) {
          if (key in mergedFlags && mergedFlags[key] !== value) {
            console.warn(
              `Feature flag '${key}' is defined in multiple config items with different values. ` +
                `Previous: ${mergedFlags[key]}, Current: ${value}. Using current value from config '${item.name}'.`,
            );
          }
        }
      }
      Object.assign(mergedFlags, item.feature_flags);
    }
  }
  if (Object.keys(mergedFlags).length > 0) {
    transformedConfig._feature_flags = mergedFlags;
  }

  return transformedConfig;
}

async function getConfig(whiteLabel: string) {
  // fetch data
  return fetch(configEndpoint + whiteLabel + '/', {
    method: 'GET',
    headers: header,
  }).then((response) => {
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }
    return response.json().then((val) => {
      return val.map((config: any) => {
        return { ...config, data: JSON.parse(config.data) };
      });
    });
  });
}

export function useGetConfig(screenLoading: boolean, whiteLabel: string) {
  const [configLoading, setLoading] = useState<boolean>(true);
  const [configResponse, setConfigResponse] = useState<Config | undefined>();

  useEffect(() => {
    setLoading(true);
    if (screenLoading) {
      return;
    }

    getConfig(whiteLabel)
      .then((value: ConfigApiResponse[]) => {
        // get data and set loading to false
        try {
          if (value !== undefined) {
            const transformedOutput: Config = transformConfigData(value);
            setConfigResponse(transformedOutput);
          } else {
            // Set empty config if value is undefined
            setConfigResponse({} as Config);
          }
        } catch (e) {
          console.error('Failed to transform config data:', e);
          // Set empty config on transformation error to prevent downstream crashes
          setConfigResponse({} as Config);
        }
        setLoading(false);
      })
      .catch((error) => {
        console.error(`Failed to load config for white label '${whiteLabel}':`, error);
        // Fallback to default config if white label config doesn't exist
        if (whiteLabel !== '_default') {
          console.warn(`Falling back to _default config`);
          getConfig('_default')
            .then((value: ConfigApiResponse[]) => {
              try {
                if (value !== undefined) {
                  const transformedOutput: Config = transformConfigData(value);
                  setConfigResponse(transformedOutput);
                } else {
                  // Set empty config if value is undefined
                  setConfigResponse({} as Config);
                }
              } catch (e) {
                console.error('Failed to transform default config:', e);
                // Set empty config on transformation error to prevent downstream crashes
                setConfigResponse({} as Config);
              }
              setLoading(false);
            })
            .catch((err) => {
              console.error('Failed to load default config:', err);
              // Set empty config on fallback failure to prevent downstream crashes
              setConfigResponse({} as Config);
              setLoading(false);
            });
        } else {
          // Set empty config when already on _default and it fails
          setConfigResponse({} as Config);
          setLoading(false);
        }
      });
  }, [screenLoading, whiteLabel]);

  return { configLoading, configResponse };
}

export function useConfig<T>(name: string, defaultValue?: T): T {
  const { config } = useContext(Context);

  if (config === undefined || config[name] === undefined) {
    if (defaultValue !== undefined) {
      return defaultValue;
    }

    throw new Error(
      `'${name}' does not exist in the config. Consider using a default value if useConfig is used before the config is loaded.`,
    );
  }

  return config[name] as T;
}

export function useFeatureFlag(flag: string): boolean {
  const { config } = useContext(Context);
  return config?._feature_flags?.[flag] ?? false;
}

export function useLocalizedLink(configKey: keyof typeof FALLBACK_FOOTER_URLS) {
  const { locale } = useContext(Context);
  const links = useConfig<Partial<Record<Language, string>>>(configKey, {});

  // Empty strings have to fall through, not just null/undefined: a white label that never
  // overrode these keys sends {"en-us": ""}, and `??` would return that empty string and
  // render a link with an empty href. These links carry legal copy, so falling back to the
  // generic MyFriendBen page is always better than pointing nowhere.
  return links[locale] || links['en-us'] || FALLBACK_FOOTER_URLS[configKey];
}
