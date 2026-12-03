import { accountIcons } from "./account/icons";
import { actionsIcons } from "./actions/icons";
import { buildingsIcons } from "./buildings/icons";
import { communicationIcons } from "./communication/icons";
import { designIcons } from "./design/icons";
import { emotesIcons } from "./emotes/icons";
import { filesIcons } from "./files/icons";
import { financeIcons } from "./finance/icons";
import { foodBeverageIcons } from "./food-beverage/icons";
import { devicesIcons } from "./devices/icons";
import { natureIcons } from "./nature/icons";
import { navigationIcons } from "./navigation/icons";
import { socialIcons } from "./social/icons";

/**
 * Icon parts grouped by category, named after the lucide.dev categories. A faded
 * variant is registered next to its icon as `<id>_idle`; `buildIcon(id, { idle: true })` finds it.
 */
export const iconTables = {
    account: accountIcons,
    actions: actionsIcons,
    buildings: buildingsIcons,
    communication: communicationIcons,
    design: designIcons,
    devices: devicesIcons,
    emotes: emotesIcons,
    files: filesIcons,
    finance: financeIcons,
    "food-beverage": foodBeverageIcons,
    nature: natureIcons,
    navigation: navigationIcons,
    social: socialIcons
} as const;

export type IconCategory = keyof typeof iconTables;
