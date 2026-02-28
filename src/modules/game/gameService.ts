/**
 * Game Service — Single Player, Firebase persistence + leaderboard
 * Uses pre-built missions for instant loading (no AI wait).
 */
import {
    doc, setDoc, getDoc, updateDoc,
    collection, query, orderBy, limit, getDocs, onSnapshot, runTransaction,
} from 'firebase/firestore';
import { db } from '../../config/firebase/config';
import {
    GameState, Territory, Mission, TERRITORY_DEFS,
    XP_PER_STAR, XP_TERRITORY_BONUS, getLevelFromXP,
    DIAMONDS_PER_STAR, DIAMONDS_LEVEL_BONUS, SHOP_ITEMS,
    GameRoom, PlayerInRoom, PLAYER_COLORS, RoomGame, WorldState,
    ACHIEVEMENTS,
} from './types';

// ─── GREENWOOD: 15 tiles (rounds) on top of this territory ─────────────────────
const GREENWOOD_MISSIONS: Mission[] = [
    { id: 'gw0', type: 'photo', title: 'Litter or Dump', instruction: 'If you see litter, an open dump, or waste left where it shouldn’t be, take a photo.', sdgType: 'SDG 15', targetObject: 'litter or open dump', lesson: 'Waste on land harms wildlife and soil. Seeing it is the first step to caring and acting.', flavor: 'The ancient forest has awakened. Its caretakers have grown weary — show them you see what needs to be healed.', completed: false, stars: 0 },
    { id: 'gw1', type: 'photo', title: 'Waste in Nature', instruction: 'Notice waste or rubbish in a natural or outdoor space. Photograph it to raise awareness.', sdgType: 'SDG 15', targetObject: 'waste in nature', lesson: 'When waste ends up in nature, it affects plants, animals, and water. Awareness matters.', flavor: 'Greenwood remembers every footprint. What you notice here echoes through the roots.', completed: false, stars: 0 },
    { id: 'gw2', type: 'photo', title: 'Polluted Spot', instruction: 'Find a place where the land or greenery is damaged or polluted. Take a photo.', sdgType: 'SDG 15', targetObject: 'damaged or polluted land', lesson: 'Damaged land and pollution remind us why protecting nature is important.', completed: false, stars: 0 },
    { id: 'gw3', type: 'photo', title: 'Trash in a Green Space', instruction: 'Find trash or waste in a park, path, or green area. Take a photo.', sdgType: 'SDG 15', targetObject: 'trash in green space', lesson: 'Waste in nature hurts wildlife and ecosystems. Seeing it builds care.', completed: false, stars: 0 },
    { id: 'gw4', type: 'photo', title: 'Single-Use Left Behind', instruction: 'Notice single-use items discarded where they shouldn’t be. Photograph them.', sdgType: 'SDG 15', targetObject: 'discarded single-use items', lesson: 'Single-use waste often ends up in nature. Awareness can reduce it.', completed: false, stars: 0 },
    { id: 'gw5', type: 'photo', title: 'Something Harming the Land', instruction: 'Find something in your surroundings that clearly harms the environment or land. Take a photo.', sdgType: 'SDG 15', targetObject: 'something harming the land', lesson: 'Awareness of what harms our planet is the first step to protecting it.', completed: false, stars: 0 },
    { id: 'gw6', type: 'photo', title: 'Overflowing or Open Bin', instruction: 'If you see an overflowing bin or waste not properly contained outdoors, take a photo.', sdgType: 'SDG 15', targetObject: 'overflowing or open bin', lesson: 'Improper waste affects soil, water, and wildlife. Noticing it helps.', completed: false, stars: 0 },
    { id: 'gw7', type: 'photo', title: 'Rubbish on the Ground', instruction: 'Notice rubbish or waste left on the ground, pavement, or path. Photograph it.', sdgType: 'SDG 15', targetObject: 'rubbish on the ground', lesson: 'Litter on the ground can reach rivers and soil. Awareness leads to change.', completed: false, stars: 0 },
    { id: 'gw8', type: 'photo', title: 'Damaged or Dying Plants', instruction: 'Find plants or trees that look damaged, dying, or stressed. Take a photo.', sdgType: 'SDG 15', targetObject: 'damaged or dying plants', lesson: 'Healthy land supports life. Damaged greenery reminds us to care for nature.', completed: false, stars: 0 },
    { id: 'gw9', type: 'photo', title: 'Plastic or Packaging Outside', instruction: 'Find plastic or packaging left outside where it doesn’t belong. Photograph it.', sdgType: 'SDG 15', targetObject: 'plastic or packaging outside', lesson: 'Plastic in nature lasts for years. Noticing it builds awareness.', completed: false, stars: 0 },
    { id: 'gw10', type: 'photo', title: 'Burned or Scorched Ground', instruction: 'If you see burned, scorched, or damaged ground, take a photo.', sdgType: 'SDG 15', targetObject: 'burned or scorched ground', lesson: 'Land damage affects ecosystems. Awareness can drive protection.', completed: false, stars: 0 },
    { id: 'gw11', type: 'photo', title: 'Waste Near Water', instruction: 'Notice waste or rubbish near a stream, pond, or water source. Take a photo.', sdgType: 'SDG 15', targetObject: 'waste near water', lesson: 'Waste near water can pollute it and harm life. Seeing it matters.', completed: false, stars: 0 },
    { id: 'gw12', type: 'photo', title: 'Discarded Containers', instruction: 'Find bottles, cans, or containers left where they shouldn’t be. Photograph them.', sdgType: 'SDG 15', targetObject: 'discarded containers', lesson: 'Containers in nature can harm animals and soil. Awareness helps.', completed: false, stars: 0 },
    { id: 'gw13', type: 'photo', title: 'Pile of Uncollected Waste', instruction: 'If you see a pile of uncollected waste or dumping, take a photo.', sdgType: 'SDG 15', targetObject: 'pile of uncollected waste', lesson: 'Uncollected waste harms land and health. Noticing it is the first step.', completed: false, stars: 0 },
    { id: 'gw14', type: 'photo', title: 'Sign of Land Neglect', instruction: 'Find any sign of land or nature being neglected or mistreated. Take a photo.', sdgType: 'SDG 15', targetObject: 'sign of land neglect', lesson: 'Neglected land loses its ability to support life. Awareness can change that.', completed: false, stars: 0 },
];

// ─── AQUA BAY: 15 tiles (water / SDG 13 themed) ─────────────────────────────────────
const AQUA_BAY_MISSIONS: Mission[] = [
    { id: 'ab0', type: 'photo', title: 'Water Leak', instruction: 'If you see a leak — dripping tap, pipe, or water running where it shouldn\'t — take a photo.', sdgType: 'SDG 13', targetObject: 'water leak or wastage', lesson: 'Leaks waste water and energy. Noticing them helps us value and protect water.', flavor: 'The waters of Aqua Bay have grown restless. Pollution creeps in unseen — become the eyes that notice.', completed: false, stars: 0 },
    { id: 'ab1', type: 'photo', title: 'Water Wastage', instruction: 'Notice water being wasted — overflowing, left running, or spilled. Photograph it.', sdgType: 'SDG 13', targetObject: 'water wastage', lesson: 'Water is precious. Being aware of wastage is the first step to using it wisely.', completed: false, stars: 0 },
    { id: 'ab2', type: 'photo', title: 'Dirty or Polluted Water', instruction: 'If you see dirty, polluted, or contaminated water (puddle, drain, canal), take a photo.', sdgType: 'SDG 13', targetObject: 'polluted or dirty water', lesson: 'Polluted water harms health and nature. Awareness can drive change.', completed: false, stars: 0 },
    { id: 'ab3', type: 'photo', title: 'Tap Left Running', instruction: 'Find a tap or faucet left running when not in use. Take a photo.', sdgType: 'SDG 13', targetObject: 'tap or faucet left running', lesson: 'Running taps waste clean water. Small habits add up.', completed: false, stars: 0 },
    { id: 'ab4', type: 'photo', title: 'Standing Water', instruction: 'Notice standing or stagnant water that could be a breeding ground or waste. Photograph it.', sdgType: 'SDG 13', targetObject: 'standing or stagnant water', lesson: 'Standing water can spread disease and waste resources. Awareness matters.', completed: false, stars: 0 },
    { id: 'ab5', type: 'photo', title: 'Overflowing Drain', instruction: 'Find an overflowing drain, gutter, or blocked water flow. Take a photo.', sdgType: 'SDG 13', targetObject: 'overflowing or blocked drain', lesson: 'Blocked drainage affects water quality and flooding. Seeing it is the first step.', completed: false, stars: 0 },
    { id: 'ab6', type: 'photo', title: 'Water Bottle Waste', instruction: 'Notice single-use water bottles or plastic left where they don\'t belong. Photograph it.', sdgType: 'SDG 13', targetObject: 'discarded water bottles or plastic', lesson: 'Plastic in water bodies harms life. Awareness can reduce waste.', completed: false, stars: 0 },
    { id: 'ab7', type: 'photo', title: 'Hose or Sprinkler Waste', instruction: 'If you see a hose or sprinkler running unnecessarily or wasting water, take a photo.', sdgType: 'SDG 13', targetObject: 'hose or sprinkler wasting water', lesson: 'Outdoor water use adds up. Noticing waste builds better habits.', completed: false, stars: 0 },
    { id: 'ab8', type: 'photo', title: 'Condensation or Drip', instruction: 'Find condensation, dripping AC, or unintended water drip. Take a photo.', sdgType: 'SDG 13', targetObject: 'condensation or unintended drip', lesson: 'Small drips waste water and energy. Awareness helps.', completed: false, stars: 0 },
    { id: 'ab9', type: 'photo', title: 'Water Near Waste', instruction: 'Notice waste or litter near a water source — stream, pond, or tap. Photograph it.', sdgType: 'SDG 13', targetObject: 'waste or litter near water', lesson: 'Waste near water can pollute it. Seeing it matters.', completed: false, stars: 0 },
    { id: 'ab10', type: 'photo', title: 'Empty Bottles or Cups', instruction: 'Find discarded bottles, cups, or containers that held drinks. Take a photo.', sdgType: 'SDG 13', targetObject: 'discarded drink containers', lesson: 'Containers often end up in waterways. Awareness can reduce it.', completed: false, stars: 0 },
    { id: 'ab11', type: 'photo', title: 'Puddle or Runoff', instruction: 'Notice a puddle, runoff, or water pooling where it might indicate waste or leak. Photograph it.', sdgType: 'SDG 13', targetObject: 'puddle, runoff, or pooling water', lesson: 'Runoff can carry pollution. Noticing it builds awareness.', completed: false, stars: 0 },
    { id: 'ab12', type: 'photo', title: 'Overflowing Sink or Basin', instruction: 'If you see a sink or basin overflowing or left full. Take a photo.', sdgType: 'SDG 13', targetObject: 'overflowing sink or basin', lesson: 'Overflow wastes water. Small actions add up.', completed: false, stars: 0 },
    { id: 'ab13', type: 'photo', title: 'Water Damage or Stain', instruction: 'Find signs of water damage, staining, or mould from moisture. Photograph it.', sdgType: 'SDG 13', targetObject: 'water damage or moisture stain', lesson: 'Water damage often indicates leaks or waste. Awareness helps.', completed: false, stars: 0 },
    { id: 'ab14', type: 'photo', title: 'Unused Running Water', instruction: 'Notice any place where water is running with no one using it. Take a photo.', sdgType: 'SDG 13', targetObject: 'water running with no one using it', lesson: 'Running water without use wastes a precious resource. Seeing it builds care.', completed: false, stars: 0 },
];

// ─── SOLAR PEAK: 15 tiles (energy / SDG 13 themed) ────────────────────────────
const SOLAR_PEAK_MISSIONS: Mission[] = [
    { id: 'sp0', type: 'photo', title: 'Lights On, Nobody Home', instruction: 'Find a light or screen left on in an empty room or space. Take a photo.', sdgType: 'SDG 13', targetObject: 'light or screen on in empty space', lesson: 'Lights and devices left on waste energy. Noticing it builds better habits.', flavor: 'Solar Peak holds the balance between light and shadow. Every watt wasted dims the path forward.', completed: false, stars: 0 },
    { id: 'sp1', type: 'photo', title: 'Plugged In, Not Used', instruction: 'Find something plugged in but not being used. Photograph it.', sdgType: 'SDG 13', targetObject: 'plugged but unused device', lesson: 'Standby power adds up. Awareness helps us switch off.', completed: false, stars: 0 },
    { id: 'sp2', type: 'photo', title: 'Obvious Energy Waste', instruction: 'Notice something clearly wasting energy — AC with open door, etc. Take a photo.', sdgType: 'SDG 13', targetObject: 'obvious energy waste', lesson: 'Small daily waste adds up. Seeing it reminds us to do better.', completed: false, stars: 0 },
    { id: 'sp3', type: 'photo', title: 'Charger Without Device', instruction: 'Find a charger plugged in with no device attached. Photograph it.', sdgType: 'SDG 13', targetObject: 'charger plugged in without device', lesson: 'Phantom load from idle chargers wastes electricity every day.', completed: false, stars: 0 },
    { id: 'sp4', type: 'photo', title: 'Open Fridge or Freezer', instruction: 'Spot a fridge, freezer, or cooler door left open. Take a photo.', sdgType: 'SDG 13', targetObject: 'open fridge or freezer door', lesson: 'Open cold-storage doors waste huge amounts of energy and cause food spoilage.', completed: false, stars: 0 },
    { id: 'sp5', type: 'photo', title: 'Daylight + Lights On', instruction: 'Find a well-lit room that also has artificial lights turned on. Photograph it.', sdgType: 'SDG 13', targetObject: 'artificial lights on in daylight', lesson: 'Using natural light saves energy. Turn lights off when the sun does the job.', completed: false, stars: 0 },
    { id: 'sp6', type: 'photo', title: 'Old Incandescent Bulb', instruction: 'Spot an old-style incandescent bulb still in use. Take a photo.', sdgType: 'SDG 13', targetObject: 'incandescent light bulb', lesson: 'LED bulbs use up to 80% less energy than incandescent ones.', completed: false, stars: 0 },
    { id: 'sp7', type: 'photo', title: 'Screen Left Idle', instruction: 'Find a computer, TV, or monitor left on with nobody using it. Photograph it.', sdgType: 'SDG 13', targetObject: 'idle screen or monitor', lesson: 'Idle screens waste power. Sleep mode and auto-off timers save a lot.', completed: false, stars: 0 },
    { id: 'sp8', type: 'photo', title: 'AC Blasting, Window Open', instruction: 'Spot air conditioning running while a window or door is open. Take a photo.', sdgType: 'SDG 13', targetObject: 'AC running with open window or door', lesson: 'Cooling an open space wastes energy and money. Sealed rooms stay cool faster.', completed: false, stars: 0 },
    { id: 'sp9', type: 'photo', title: 'Multiple Power Strips', instruction: 'Find a power strip loaded with many plugged-in devices. Photograph it.', sdgType: 'SDG 13', targetObject: 'overloaded power strip', lesson: 'Many devices on standby add up. Switching off the strip saves them all.', completed: false, stars: 0 },
    { id: 'sp10', type: 'photo', title: 'Running Appliance', instruction: 'Find a washing machine, dryer, or dishwasher running less than half full. Take a photo.', sdgType: 'SDG 13', targetObject: 'appliance running not full', lesson: 'Full loads use the same energy as half loads. Wait until full.', completed: false, stars: 0 },
    { id: 'sp11', type: 'photo', title: 'Hot Water Waste', instruction: 'Notice a hot tap left running unnecessarily. Photograph it.', sdgType: 'SDG 13', targetObject: 'hot water tap left running', lesson: 'Heating water is energy-intensive. Turning it off quickly helps.', completed: false, stars: 0 },
    { id: 'sp12', type: 'photo', title: 'Bright Outdoor Lights', instruction: 'Find bright outdoor or security lights on during the daytime. Take a photo.', sdgType: 'SDG 13', targetObject: 'outdoor lights on in daytime', lesson: 'Timers and sensors prevent daytime waste from outdoor lighting.', completed: false, stars: 0 },
    { id: 'sp13', type: 'photo', title: 'Energy Label Spotted', instruction: 'Find an energy efficiency label on any appliance. Photograph it.', sdgType: 'SDG 13', targetObject: 'energy efficiency label', lesson: 'Energy labels help us pick appliances that save power and money.', completed: false, stars: 0 },
    { id: 'sp14', type: 'photo', title: 'Solar Panel or Renewable', instruction: 'Spot a solar panel, wind turbine, or any renewable energy source. Take a photo.', sdgType: 'SDG 13', targetObject: 'solar panel or renewable energy', lesson: 'Renewables reduce our dependence on fossil fuels. Every panel counts.', completed: false, stars: 0 },
];

// ─── URBAN CORE: 15 tiles (sustainable cities / SDG 11 themed) ─────────────────
const URBAN_CORE_MISSIONS: Mission[] = [
    { id: 'uc0', type: 'photo', title: 'Open Dump or Overflowing Bin', instruction: 'If you see an open dump, overflowing bin, or waste not properly contained, take a photo.', sdgType: 'SDG 11', targetObject: 'open dump or overflowing waste', lesson: 'Improper waste affects health and the environment. Awareness leads to better solutions.', flavor: 'Urban Core hides its wounds beneath concrete. The city needs guardians who look closer.', completed: false, stars: 0 },
    { id: 'uc1', type: 'photo', title: 'Waste in the Street', instruction: 'Notice rubbish or waste left on the street, pavement, or public space. Photograph it.', sdgType: 'SDG 11', targetObject: 'waste in street or public space', lesson: 'Street waste harms cities and nature. Noticing it is the first step to change.', completed: false, stars: 0 },
    { id: 'uc2', type: 'photo', title: 'Broken Infrastructure', instruction: 'Find broken bins, damaged recycling points, or infrastructure not working as it should. Take a photo.', sdgType: 'SDG 11', targetObject: 'broken or misused waste infrastructure', lesson: 'When bins and recycling don\'t work, waste ends up in the wrong place.', completed: false, stars: 0 },
    { id: 'uc3', type: 'photo', title: 'Blocked Sidewalk', instruction: 'Find a sidewalk or walkway blocked by parked vehicles, construction, or debris. Photograph it.', sdgType: 'SDG 11', targetObject: 'blocked sidewalk or walkway', lesson: 'Accessible walkways make cities safer and more inclusive for everyone.', completed: false, stars: 0 },
    { id: 'uc4', type: 'photo', title: 'Missing or Broken Signage', instruction: 'Spot a missing, broken, or unreadable street sign or public notice. Take a photo.', sdgType: 'SDG 11', targetObject: 'missing or broken signage', lesson: 'Good signage helps people navigate safely and builds better communities.', completed: false, stars: 0 },
    { id: 'uc5', type: 'photo', title: 'Pothole or Road Damage', instruction: 'Find a pothole, crack, or significant road damage. Photograph it.', sdgType: 'SDG 11', targetObject: 'pothole or road damage', lesson: 'Well-maintained roads are essential for safe and sustainable transport.', completed: false, stars: 0 },
    { id: 'uc6', type: 'photo', title: 'Graffiti or Vandalism', instruction: 'Notice graffiti or vandalism on public property. Take a photo.', sdgType: 'SDG 11', targetObject: 'graffiti or vandalism', lesson: 'Maintaining public spaces builds community pride and safety.', completed: false, stars: 0 },
    { id: 'uc7', type: 'photo', title: 'Unmaintained Green Space', instruction: 'Find a public green space, park, or garden that looks neglected. Photograph it.', sdgType: 'SDG 11', targetObject: 'unmaintained public green space', lesson: 'Green spaces improve mental health and air quality when properly maintained.', completed: false, stars: 0 },
    { id: 'uc8', type: 'photo', title: 'Overflowing Public Bin', instruction: 'Spot a public rubbish bin that is overflowing or surrounded by litter. Take a photo.', sdgType: 'SDG 11', targetObject: 'overflowing public bin', lesson: 'Regular waste collection keeps cities clean and healthy for all.', completed: false, stars: 0 },
    { id: 'uc9', type: 'photo', title: 'Unsafe Crossing', instruction: 'Find a pedestrian crossing that feels unsafe — faded markings, no signals, poor visibility. Photograph it.', sdgType: 'SDG 11', targetObject: 'unsafe pedestrian crossing', lesson: 'Safe crossings save lives. Awareness can push for improvements.', completed: false, stars: 0 },
    { id: 'uc10', type: 'photo', title: 'Construction Waste', instruction: 'Notice construction materials or debris left in public spaces. Take a photo.', sdgType: 'SDG 11', targetObject: 'construction waste in public area', lesson: 'Responsible construction keeps communities safe and clean.', completed: false, stars: 0 },
    { id: 'uc11', type: 'photo', title: 'Abandoned Vehicle or Object', instruction: 'Find an abandoned vehicle, appliance, or large object in a public area. Photograph it.', sdgType: 'SDG 11', targetObject: 'abandoned vehicle or large object', lesson: 'Abandoned items take up public space and can be hazardous.', completed: false, stars: 0 },
    { id: 'uc12', type: 'photo', title: 'Poor Street Lighting', instruction: 'Find a street or public area with broken or missing lighting. Take a photo.', sdgType: 'SDG 11', targetObject: 'poor or missing street lighting', lesson: 'Good lighting makes cities safer for everyone, especially at night.', completed: false, stars: 0 },
    { id: 'uc13', type: 'photo', title: 'Noise Pollution', instruction: 'Notice a source of excessive noise in a residential or public area. Photograph the source.', sdgType: 'SDG 11', targetObject: 'source of noise pollution', lesson: 'Noise pollution affects health and quality of life in cities.', completed: false, stars: 0 },
    { id: 'uc14', type: 'photo', title: 'Accessible Ramp or Feature', instruction: 'Find an accessibility ramp, tactile paving, or inclusive design feature. Take a photo.', sdgType: 'SDG 11', targetObject: 'accessibility feature', lesson: 'Inclusive design makes cities welcoming for people of all abilities.', completed: false, stars: 0 },
];

// ─── WILD HAVEN: 15 tiles (life on land / SDG 15 themed) ──────────────────────
const WILD_HAVEN_MISSIONS: Mission[] = [
    { id: 'wh0', type: 'photo', title: 'Trash Where It Doesn\'t Belong', instruction: 'Find trash or waste in a place it shouldn\'t be — park, path, or green area. Take a photo.', sdgType: 'SDG 15', targetObject: 'trash in wrong place', lesson: 'Waste in nature hurts wildlife and ecosystems. Seeing it builds care.', flavor: 'Wild Haven is the last refuge. Its creatures have no voice — you must be their witness.', completed: false, stars: 0 },
    { id: 'wh1', type: 'photo', title: 'Single-Use Left Behind', instruction: 'Notice single-use items discarded where they shouldn\'t be. Photograph them.', sdgType: 'SDG 15', targetObject: 'discarded single-use items', lesson: 'Single-use waste often ends up in nature. Awareness can reduce it.', completed: false, stars: 0 },
    { id: 'wh2', type: 'photo', title: 'Something Harming the Environment', instruction: 'Find something in your surroundings that clearly harms the environment. Take a photo.', sdgType: 'SDG 15', targetObject: 'something harming the environment', lesson: 'Awareness of what harms our planet is the first step to protecting it.', completed: false, stars: 0 },
    { id: 'wh3', type: 'photo', title: 'Animal Habitat Disturbance', instruction: 'Spot an area where animal habitats seem disturbed or damaged. Photograph it.', sdgType: 'SDG 15', targetObject: 'disturbed animal habitat', lesson: 'Wildlife needs safe habitats. Noticing disturbances helps protect them.', completed: false, stars: 0 },
    { id: 'wh4', type: 'photo', title: 'Healthy Tree or Plant', instruction: 'Find a beautiful, healthy tree or plant thriving in your area. Take a photo.', sdgType: 'SDG 15', targetObject: 'healthy tree or plant', lesson: 'Healthy plants remind us why protecting nature matters.', completed: false, stars: 0 },
    { id: 'wh5', type: 'photo', title: 'Bird or Wildlife Spotted', instruction: 'Spot a bird, insect, or any wildlife in its natural setting. Photograph it.', sdgType: 'SDG 15', targetObject: 'bird or wildlife', lesson: 'Biodiversity is a sign of a healthy ecosystem. Every creature counts.', completed: false, stars: 0 },
    { id: 'wh6', type: 'photo', title: 'Eroded or Bare Soil', instruction: 'Find an area with soil erosion or bare earth where plants should be. Take a photo.', sdgType: 'SDG 15', targetObject: 'eroded or bare soil', lesson: 'Soil erosion threatens food production and ecosystems.', completed: false, stars: 0 },
    { id: 'wh7', type: 'photo', title: 'Invasive Plant Species', instruction: 'Spot a plant that looks like it doesn\'t belong — overgrown vines or unfamiliar species. Photograph it.', sdgType: 'SDG 15', targetObject: 'invasive or out-of-place plant', lesson: 'Invasive species can crowd out native plants and disrupt ecosystems.', completed: false, stars: 0 },
    { id: 'wh8', type: 'photo', title: 'Natural Water Source', instruction: 'Find a natural water source — stream, pond, or spring. Take a photo.', sdgType: 'SDG 15', targetObject: 'natural water source', lesson: 'Natural water sources support entire ecosystems of plants and animals.', completed: false, stars: 0 },
    { id: 'wh9', type: 'photo', title: 'Fallen or Dead Tree', instruction: 'Notice a fallen or dead tree. Photograph it.', sdgType: 'SDG 15', targetObject: 'fallen or dead tree', lesson: 'Even dead trees provide habitat for insects, fungi, and small animals.', completed: false, stars: 0 },
    { id: 'wh10', type: 'photo', title: 'Wildflowers or Native Plants', instruction: 'Find wildflowers or native plants growing naturally. Take a photo.', sdgType: 'SDG 15', targetObject: 'wildflowers or native plants', lesson: 'Native plants support local pollinators and wildlife diversity.', completed: false, stars: 0 },
    { id: 'wh11', type: 'photo', title: 'Footpath Through Nature', instruction: 'Find a footpath or trail through a natural area. Photograph it.', sdgType: 'SDG 15', targetObject: 'footpath through nature', lesson: 'Designated paths protect surrounding nature from being trampled.', completed: false, stars: 0 },
    { id: 'wh12', type: 'photo', title: 'Compost or Natural Decay', instruction: 'Spot composting, mulch, or natural decay returning nutrients to soil. Take a photo.', sdgType: 'SDG 15', targetObject: 'compost or natural decay', lesson: 'Decomposition recycles nutrients and sustains healthy ecosystems.', completed: false, stars: 0 },
    { id: 'wh13', type: 'photo', title: 'Fence or Barrier in Nature', instruction: 'Find a fence or barrier protecting a natural area or wildlife zone. Photograph it.', sdgType: 'SDG 15', targetObject: 'protective fence or barrier', lesson: 'Barriers help protect sensitive habitats from human disturbance.', completed: false, stars: 0 },
    { id: 'wh14', type: 'photo', title: 'Mushrooms or Fungi', instruction: 'Spot mushrooms or fungi growing in a natural setting. Take a photo.', sdgType: 'SDG 15', targetObject: 'mushrooms or fungi', lesson: 'Fungi are essential decomposers that keep ecosystems healthy.', completed: false, stars: 0 },
];


// ─── GAME STATE (per user) ──────────────────────────────────────────

/** Load or create a game for the current user */
export async function loadOrCreateGame(uid: string): Promise<GameState> {
    const ref = doc(db, 'games', uid);
    const snap = await getDoc(ref);

    if (snap.exists()) {
        const data = snap.data() as GameState;
        // Migrate old saves
        if (data.xp === undefined) { data.xp = 0; data.level = 1; }
        if (data.diamonds === undefined) { data.diamonds = 0; data.inventory = {}; }
        if (!data.achievements) { data.achievements = {}; }
        const cloneMission = (existing: Mission[]) => {
            const byId = new Map(existing.map(m => [m.id, m]));
            return (m: Mission) => {
                const ex = byId.get(m.id);
                return { ...JSON.parse(JSON.stringify(m)), completed: ex?.completed ?? false, stars: ex?.stars ?? 0 };
            };
        };
        let migrated = false;
        const gw = data.territories?.[0];
        if (gw && gw.missions && gw.missions.length < 15) {
            data.territories = [...(data.territories || [])];
            data.territories[0] = { ...gw, missions: GREENWOOD_MISSIONS.map(cloneMission(gw.missions as Mission[])) };
            migrated = true;
        }
        const ab = data.territories?.[1];
        if (ab && ab.missions && ab.missions.length < 15) {
            if (!data.territories) data.territories = [];
            data.territories = [...data.territories];
            data.territories[1] = { ...ab, missions: AQUA_BAY_MISSIONS.map(cloneMission(ab.missions as Mission[])) };
            migrated = true;
        }
        const sp = data.territories?.[2];
        if (sp && sp.missions && sp.missions.length < 15) {
            if (!data.territories) data.territories = [];
            data.territories = [...data.territories];
            data.territories[2] = { ...sp, missions: SOLAR_PEAK_MISSIONS.map(cloneMission(sp.missions as Mission[])) };
            migrated = true;
        }
        const uc = data.territories?.[3];
        if (uc && uc.missions && uc.missions.length < 15) {
            if (!data.territories) data.territories = [];
            data.territories = [...data.territories];
            data.territories[3] = { ...uc, missions: URBAN_CORE_MISSIONS.map(cloneMission(uc.missions as Mission[])) };
            migrated = true;
        }
        const wh = data.territories?.[4];
        if (wh && wh.missions && wh.missions.length < 15) {
            if (!data.territories) data.territories = [];
            data.territories = [...data.territories];
            data.territories[4] = { ...wh, missions: WILD_HAVEN_MISSIONS.map(cloneMission(wh.missions as Mission[])) };
            migrated = true;
        }
        if (migrated) await setDoc(ref, data);
        return data;
    }

    // No game yet — create instantly with pre-built missions
    const game = createNewGame();
    await setDoc(ref, game);
    return game;
}

/** Create a brand new game with pre-built missions (instant, no AI) */
export function createNewGame(): GameState {
    const clone = (m: Mission) => ({ ...JSON.parse(JSON.stringify(m)), completed: false, stars: 0 });

    // Greenwood (territory 0): 15 tiles
    const greenwoodMissions: Mission[] = GREENWOOD_MISSIONS.map(clone);
    // Aqua Bay (territory 1): 15 tiles
    const aquaBayMissions: Mission[] = AQUA_BAY_MISSIONS.map(clone);
    const territories: Territory[] = TERRITORY_DEFS.map((def, i) => {
        if (i === 0) {
            return { id: 'territory_0', name: def.name, sdgType: def.sdgType, emoji: def.emoji, missions: greenwoodMissions, status: 'unclaimed' as const };
        }
        if (i === 1) {
            return { id: 'territory_1', name: def.name, sdgType: def.sdgType, emoji: def.emoji, missions: aquaBayMissions, status: 'unclaimed' as const };
        }
        if (i === 2) {
            const solarPeakMissions: Mission[] = SOLAR_PEAK_MISSIONS.map(clone);
            return { id: 'territory_2', name: def.name, sdgType: def.sdgType, emoji: def.emoji, missions: solarPeakMissions, status: 'unclaimed' as const };
        }
        if (i === 3) {
            const urbanCoreMissions: Mission[] = URBAN_CORE_MISSIONS.map(clone);
            return { id: 'territory_3', name: def.name, sdgType: def.sdgType, emoji: def.emoji, missions: urbanCoreMissions, status: 'unclaimed' as const };
        }
        const wildHavenMissions: Mission[] = WILD_HAVEN_MISSIONS.map(clone);
        return { id: 'territory_4', name: def.name, sdgType: def.sdgType, emoji: def.emoji, missions: wildHavenMissions, status: 'unclaimed' as const };
    });

    return {
        territories,
        totalScore: 0,
        territoriesClaimed: 0,
        startedAt: Date.now(),
        lastPlayedAt: Date.now(),
        xp: 0,
        level: 1,
        diamonds: 0,
        inventory: {},
        achievements: {},
        roomGamesPlayed: 0,
        roomGamesWon: 0,
    };
}

/**
 * Check all achievements against current game state and unlock any newly earned ones.
 * Returns the list of newly unlocked achievement IDs (so the caller can show toasts).
 */
export function checkAchievements(game: GameState): string[] {
    if (!game.achievements) game.achievements = {};
    const unlocked = game.achievements;
    const newlyUnlocked: string[] = [];

    const totalCompleted = game.territories.reduce(
        (s, t) => s + t.missions.filter(m => m.completed).length, 0,
    );
    const totalMissions = game.territories.reduce((s, t) => s + t.missions.length, 0);

    const check = (id: string, condition: boolean) => {
        if (!unlocked[id] && condition) {
            unlocked[id] = Date.now();
            const def = ACHIEVEMENTS.find(a => a.id === id);
            if (def) game.diamonds = (game.diamonds || 0) + def.diamondReward;
            newlyUnlocked.push(id);
        }
    };

    // Missions
    check('first_mission',    totalCompleted >= 1);
    check('five_missions',    totalCompleted >= 5);
    check('fifteen_missions', totalCompleted >= 15);
    check('thirty_missions',  totalCompleted >= 30);
    check('all_missions',     totalCompleted >= totalMissions && totalMissions > 0);

    // Territories
    check('first_territory',   game.territoriesClaimed >= 1);
    check('three_territories', game.territoriesClaimed >= 3);
    check('all_territories',   game.territoriesClaimed >= 5);

    // Leveling
    check('level_2', (game.level || 1) >= 2);
    check('level_3', (game.level || 1) >= 3);
    check('level_5', (game.level || 1) >= 5);

    // Score
    check('score_500',  game.totalScore >= 500);
    check('score_2000', game.totalScore >= 2000);
    check('score_5000', game.totalScore >= 5000);

    // Social
    check('first_room',  (game.roomGamesPlayed || 0) >= 1);
    check('room_winner', (game.roomGamesWon || 0) >= 1);

    // Collection
    check('fifty_diamonds',       (game.diamonds || 0) >= 50);
    check('two_hundred_diamonds', (game.diamonds || 0) >= 200);

    return newlyUnlocked;
}

/** Record a room game played (and optionally won) — for social achievements */
export async function recordRoomGameResult(uid: string, won: boolean): Promise<string[]> {
    const ref = doc(db, 'games', uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) return [];
    const game = snap.data() as GameState;
    game.roomGamesPlayed = (game.roomGamesPlayed || 0) + 1;
    if (won) game.roomGamesWon = (game.roomGamesWon || 0) + 1;
    const newlyUnlocked = checkAchievements(game);
    if (newlyUnlocked.length > 0 || won) await setDoc(ref, game);
    return newlyUnlocked;
}

/** Complete a mission and save to Firebase. In room mode, claims in room. Single-player: no shared claims. */
export async function completeMission(
    uid: string,
    game: GameState,
    territoryIndex: number,
    missionIndex: number,
    stars: number,
    boosterActive: boolean = false,
    roomCode?: string,
    singlePlayer: boolean = false,
): Promise<GameState> {
    const territory = game.territories[territoryIndex];
    const mission = territory.missions[missionIndex];

    mission.completed = true;
    mission.stars = stars;

    // Check if all missions in this territory are done
    const allDone = territory.missions.every(m => m.completed);
    if (allDone) {
        territory.status = 'claimed';
        game.territoriesClaimed += 1;
    } else {
        territory.status = 'in_progress';
    }

    // Single-player: no shared claims (progress is local only). Room: claim in room. Normal: claim globally.
    if (!singlePlayer) {
        if (roomCode) {
            try {
                await claimMissionInRoom(roomCode, uid, territoryIndex, missionIndex, allDone);
            } catch (e: any) {
                console.error('❌ [GAME] claimMissionInRoom error:', JSON.stringify({ code: e?.code, message: e?.message }));
                console.error('❌ [GAME] claimMissionInRoom full error:', e);
                throw e;
            }
        } else {
            try { await claimMissionGlobally(uid, territoryIndex, missionIndex, allDone); } catch (e) { console.error('claimMissionGlobally', e); }
        }
    }

    // Update score + XP
    const basePoints = stars * 100;
    game.totalScore += boosterActive ? basePoints * 2 : basePoints;
    const xpEarned = stars * XP_PER_STAR + (allDone ? XP_TERRITORY_BONUS : 0);
    game.xp = (game.xp || 0) + xpEarned;
    const prevLevel = game.level || 1;
    game.level = getLevelFromXP(game.xp);

    // Award diamonds
    let diamondsEarned = stars * DIAMONDS_PER_STAR;
    if (game.level > prevLevel) diamondsEarned += DIAMONDS_LEVEL_BONUS; // level-up bonus
    game.diamonds = (game.diamonds || 0) + diamondsEarned;
    if (!game.inventory) game.inventory = {};

    game.lastPlayedAt = Date.now();

    // Check achievements (may award bonus diamonds)
    const newAchievements = checkAchievements(game);

    // Save to Firebase
    const ref = doc(db, 'games', uid);
    await setDoc(ref, game);

    // Update leaderboard entry
    await updateLeaderboard(uid, game);

    return { ...game };
}

/** Reset game — start fresh (also removes this user's claims from the global world) */
export async function resetGame(uid: string): Promise<GameState> {
    const game = createNewGame();
    const ref = doc(db, 'games', uid);
    await setDoc(ref, game);

    // Also reset the user's persistent total points (if user doc exists)
    try {
    const userRef = doc(db, 'users', `user_${uid}`);
    await updateDoc(userRef, { totalPoints: 0 });
    } catch {
        // User profile doc may not exist yet; reset still succeeds
    }

    // Remove this user's claims from the global world
    try {
        await runTransaction(db, async (tx) => {
            const snap = await tx.get(WORLD_REF);
            if (!snap.exists()) return;
            const data = snap.data();
            const territoryClaims: Record<string, string> = { ...(data.territoryClaims || {}) };
            const missionClaims: Record<string, string> = { ...(data.missionClaims || {}) };
            for (const [k, v] of Object.entries(territoryClaims)) { if (v === uid) delete territoryClaims[k]; }
            for (const [k, v] of Object.entries(missionClaims)) { if (v === uid) delete missionClaims[k]; }
            tx.set(WORLD_REF, { territoryClaims, missionClaims }, { merge: true });
        });
    } catch (e) { console.error('resetGame world cleanup', e); }

    // Sync leaderboard with the reset state
    await updateLeaderboard(uid, game);

    return game;
}

/** Buy an item from the shop */
export async function buyShopItem(uid: string, game: GameState, itemId: string): Promise<GameState> {
    const item = SHOP_ITEMS.find(i => i.id === itemId);
    if (!item) throw new Error('Item not found');
    if ((game.diamonds || 0) < item.price) throw new Error('Not enough diamonds');

    game.diamonds -= item.price;
    if (!game.inventory) game.inventory = {};
    game.inventory[itemId] = (game.inventory[itemId] || 0) + 1;
    game.lastPlayedAt = Date.now();

    const ref = doc(db, 'games', uid);
    await setDoc(ref, game);
    return { ...game };
}

/** Use an inventory item (decrements count) */
export async function useInventoryItem(uid: string, game: GameState, itemId: string): Promise<GameState> {
    if (!game.inventory?.[itemId] || game.inventory[itemId] <= 0) {
        throw new Error('Item not in inventory');
    }
    game.inventory[itemId] -= 1;
    game.lastPlayedAt = Date.now();

    const ref = doc(db, 'games', uid);
    await setDoc(ref, game);
    return { ...game };
}

// ─── LEADERBOARD ────────────────────────────────────────────────────

/** Update user's leaderboard entry */
async function updateLeaderboard(uid: string, game: GameState) {
    try {
        const userRef = doc(db, 'users', `user_${uid}`);
        const userSnap = await getDoc(userRef);
        const displayName = userSnap.exists() ? (userSnap.data().displayName || 'Player') : 'Player';

        await setDoc(doc(db, 'leaderboard', uid), {
            uid,
            displayName,
            territoryPoints: game.totalScore,
            territoriesClaimed: game.territoriesClaimed,
        }, { merge: true });
    } catch (e) {
        console.error('Leaderboard update error:', e);
    }
}

/** Get leaderboard — top 20 players */
export async function getLeaderboard() {
    try {
        const q = query(
            collection(db, 'leaderboard'),
            orderBy('territoryPoints', 'desc'),
            limit(20),
        );
        const snap = await getDocs(q);
        return snap.docs.map(d => ({ uid: d.id, ...d.data() }));
    } catch {
        return [];
    }
}

// ─── MULTIPLAYER ROOMS (each player has their own colour) ─────────────────────

function generateRoomCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
}

/** Create a room; host is player 0 and gets the first player colour. */
export async function createRoom(hostUid: string, displayName: string): Promise<string> {
    const code = generateRoomCode();
    const hostColor = PLAYER_COLORS[0];
    const room: GameRoom = {
        code,
        hostId: hostUid,
        status: 'waiting',
        players: [{ uid: hostUid, displayName, color: hostColor }],
    };
    const ref = doc(db, 'rooms', code);
    await setDoc(ref, room);
    return code;
}

/** Join a room; new player gets the next available player colour. */
export async function joinRoom(code: string, uid: string, displayName: string): Promise<void> {
    const ref = doc(db, 'rooms', code.toUpperCase());
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Room not found');
    const room = snap.data() as GameRoom;
    if (room.players.length >= 4) throw new Error('Room is full');
    if (room.players.some(p => p.uid === uid)) return; // already in room
    const color = PLAYER_COLORS[room.players.length];
    room.players = [...room.players, { uid, displayName, color }];
    await setDoc(ref, room);
}

/** Remove a player from a room. If fewer than 2 remain in a playing game, mark it ended. */
export async function quitRoom(code: string, uid: string): Promise<void> {
    const ref = doc(db, 'rooms', code.toUpperCase());
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const room = snap.data() as GameRoom;
    room.players = room.players.filter(p => p.uid !== uid);
    if (room.status === 'playing' && room.players.length < 2) {
        room.status = 'ended';
    }
    await setDoc(ref, room);
}

/** Update a player's avatar in the room (called after AI generates it). */
export async function updatePlayerAvatar(code: string, uid: string, avatarUrl: string): Promise<void> {
    const ref = doc(db, 'rooms', code.toUpperCase());
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const room = snap.data() as GameRoom;
    room.players = room.players.map(p => p.uid === uid ? { ...p, avatarUrl } : p);
    await setDoc(ref, room);
}

/** Subscribe to room updates (e.g. when another player joins). */
export function subscribeToRoom(code: string, onUpdate: (room: GameRoom) => void): () => void {
    console.log('🔍 [GAME] Setting up room listener for:', code);
    const ref = doc(db, 'rooms', code.toUpperCase());
    return onSnapshot(ref, (snap) => {
        console.log('✅ [GAME] Room snapshot received');
        if (!snap.exists()) return;
        onUpdate(snap.data() as GameRoom);
    }, (error) => {
        console.error('❌ [GAME] Room listener error:', error.code, error.message);
        console.error('❌ [GAME] Room full error:', JSON.stringify({ code: error?.code, message: error?.message }));
    });
}

/** Start the game (host only); creates per-user games, shared room game, and sets room status to playing. */
export async function startGame(roomCode: string, timerMinutes: number = 10): Promise<void> {
    const ref = doc(db, 'rooms', roomCode.toUpperCase());
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Room not found');
    const room = snap.data() as GameRoom;
    if (room.status !== 'waiting') throw new Error('Game already started');
    const code = roomCode.toUpperCase();
    const roomGame: RoomGame = { roomCode: code, territoryClaims: {}, missionClaims: {} };
    await setDoc(doc(db, 'roomGames', code), roomGame, { merge: false });
    for (const player of room.players) {
        const game = createNewGame();
        await setDoc(doc(db, 'games', player.uid), game, { merge: false });
    }
    await updateDoc(ref, { status: 'playing', timerMinutes, startedAt: Date.now() });
}

/** Subscribe to shared room game (territory claims). */
export function subscribeToRoomGame(roomCode: string, onUpdate: (game: RoomGame) => void): () => void {
    console.log('🔍 [GAME] Setting up roomGame listener for:', roomCode);
    const ref = doc(db, 'roomGames', roomCode.toUpperCase());
    return onSnapshot(ref, (snap) => {
        console.log('✅ [GAME] RoomGame snapshot received');
        if (!snap.exists()) return;
        onUpdate(snap.data() as RoomGame);
    }, (error) => {
        console.error('❌ [GAME] RoomGame listener error:', error.code, error.message);
        console.error('❌ [GAME] RoomGame full error:', JSON.stringify({ code: error?.code, message: error?.message, name: error?.name }));
    });
}

/** Get current room game once. */
export async function getRoomGame(roomCode: string): Promise<RoomGame | null> {
    const snap = await getDoc(doc(db, 'roomGames', roomCode.toUpperCase()));
    return snap.exists() ? (snap.data() as RoomGame) : null;
}

/** Claim a territory in the room (called when a player completes all missions in that territory). */
export async function claimTerritoryInRoom(roomCode: string, uid: string, territoryIndex: number): Promise<void> {
    const ref = doc(db, 'roomGames', roomCode.toUpperCase());
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const roomGame = snap.data() as RoomGame;
    const key = String(territoryIndex);
    if (roomGame.territoryClaims[key]) return;
    await updateDoc(ref, { [`territoryClaims.${key}`]: uid });
}

/** Claim an individual mission tile in the room. Also claims territory if all missions done. */
export async function claimMissionInRoom(roomCode: string, uid: string, territoryIndex: number, missionIndex: number, allDone: boolean): Promise<void> {
    const ref = doc(db, 'roomGames', roomCode.toUpperCase());
    const missionKey = `${territoryIndex}_${missionIndex}`;
    const updates: Record<string, any> = { [`missionClaims.${missionKey}`]: uid };
    if (allDone) {
        const key = String(territoryIndex);
        const snap = await getDoc(ref);
        if (snap.exists()) {
            const roomGame = snap.data() as RoomGame;
            if (!roomGame.territoryClaims?.[key]) {
                updates[`territoryClaims.${key}`] = uid;
            }
        }
    }
    await updateDoc(ref, updates);
}

// ─── GLOBAL WORLD (everyone plays in one world; no room needed) ─────────────────

const WORLD_REF = doc(db, 'world', 'global');

/** Subscribe to global world state (territory claims + player colors/names). */
export function subscribeToWorldState(onUpdate: (state: WorldState | null) => void): () => void {
    console.log('🔍 [GAME] Setting up worldState listener');
    return onSnapshot(WORLD_REF, (snap) => {
        console.log('✅ [GAME] WorldState snapshot received');
        if (!snap.exists()) {
            onUpdate(null);
            return;
        }
        const data = snap.data();
        onUpdate({
            territoryClaims: data.territoryClaims || {},
            missionClaims: data.missionClaims || {},
            playerColors: data.playerColors || {},
            playerNames: data.playerNames || {},
        });
    }, (error) => {
        console.error('❌ [GAME] WorldState listener error:', error.code, error.message);
    });
}

/** Claim an individual mission (tile/node) globally. Also claims the whole territory if all missions done. Assigns color/name if first time. */
export async function claimMissionGlobally(uid: string, territoryIndex: number, missionIndex: number, allMissionsDone: boolean): Promise<void> {
    const missionKey = `${territoryIndex}_${missionIndex}`;
    const territoryKey = String(territoryIndex);
    await runTransaction(db, async (tx) => {
        const snap = await tx.get(WORLD_REF);
        const data = snap.exists() ? snap.data() : {};

        const missionClaims: Record<string, string> = { ...(data?.missionClaims || {}) };
        if (missionClaims[missionKey]) return; // already claimed by someone
        missionClaims[missionKey] = uid;

        const territoryClaims: Record<string, string> = { ...(data?.territoryClaims || {}) };
        if (allMissionsDone && !territoryClaims[territoryKey]) {
            territoryClaims[territoryKey] = uid;
        }

        const playerColors: Record<string, string> = { ...(data?.playerColors || {}) };
        const playerNames: Record<string, string> = { ...(data?.playerNames || {}) };

        if (!playerColors[uid]) {
            const used = new Set(Object.values(playerColors));
            const next = PLAYER_COLORS.find(c => !used.has(c)) ?? '#6B7280';
            playerColors[uid] = next;
        }
        if (!playerNames[uid]) {
            try {
                const userSnap = await tx.get(doc(db, 'users', `user_${uid}`));
                playerNames[uid] = userSnap.exists() ? (userSnap.data()?.displayName || 'Player') : 'Player';
            } catch {
                playerNames[uid] = 'Player';
            }
        }

        tx.set(WORLD_REF, {
            territoryClaims,
            missionClaims,
            playerColors,
            playerNames,
        }, { merge: true });
    });
}
