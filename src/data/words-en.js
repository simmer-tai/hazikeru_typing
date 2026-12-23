// 英語のお題。種類ごとに、空白・改行区切りで並べる。小文字とハイフンだけ。
import { parseEn } from './parse.js';

const RAW = {
  food: `
    popcorn lemon cookie jelly noodle pepper mango waffle pickle muffin coffee soda honey butter toast marshmallow watermelon peppermint
    pancake doughnut croissant bagel pretzel biscuit brownie cupcake cheesecake gingerbread macaron pudding custard caramel toffee chocolate
    vanilla cinnamon ginger basil rosemary saffron paprika mustard vinegar mayonnaise avocado broccoli carrot cucumber pumpkin potato tomato
    mushroom spinach zucchini eggplant radish garlic onion celery peanut almond cashew walnut pistachio hazelnut coconut pineapple banana
    strawberry blueberry raspberry cranberry blackberry cherry apricot peach plum grapefruit tangerine papaya kiwi melon orange apple
    spaghetti lasagna ravioli risotto omelet sandwich burrito taco nachos hamburger dumpling ramen sushi tempura curry chowder casserole
    porridge granola yogurt cheddar mozzarella smoothie milkshake lemonade espresso cappuccino latte cocoa cider sherbet gelato
  `,
  nature: `
    breeze ripple thunder rainbow snowflake avalanche raindrop puddle island lagoon seashell sunflower clover bamboo cactus meadow canyon waterfall
    aurora horizon sunset midnight mountain valley river ocean desert forest jungle volcano glacier iceberg tundra prairie savanna
    lightning drizzle blizzard hurricane tornado monsoon frost icicle snowfall sunshine sunbeam moonlight starlight twilight daybreak
    cloudburst whirlpool current driftwood pebble boulder crystal amber coral seaweed starfish blossom petal lavender daisy tulip
    orchid marigold dandelion hydrangea lilac jasmine ivy moss fern willow maple cedar cypress eucalyptus acorn pinecone mistletoe
    evergreen orchard vineyard garden greenhouse spring summer autumn winter mist fog dew
  `,
  animals: `
    dolphin penguin otter hamster kitten puppy flamingo butterfly firefly dragonfly elephant giraffe kangaroo koala panda raccoon squirrel
    chipmunk hedgehog porcupine platypus armadillo chameleon gecko iguana tortoise alligator crocodile hippopotamus rhinoceros zebra
    antelope gazelle cheetah leopard panther tiger lion wolf fox rabbit badger beaver walrus seal narwhal whale octopus jellyfish
    seahorse stingray lobster crab shrimp salmon goldfish sparrow robin swallow hummingbird woodpecker parrot toucan peacock pelican
    ostrich owl falcon eagle ladybug bumblebee cricket grasshopper caterpillar snail tadpole alpaca llama donkey pony sheepdog corgi
    dachshund
  `,
  space: `
    pixel rocket orbit comet planet galaxy gravity satellite eclipse cosmic infinite constellation asteroid meteor nebula supernova universe
    astronaut spaceship telescope observatory mercury venus mars jupiter saturn uranus neptune pluto lunar solar stellar interstellar
    lightyear wormhole spacewalk launchpad countdown liftoff antenna robot android hologram laser quantum particle photon neutron electron
    molecule magnet voltage circuit signal machine engine turbine gadget invention future teleport hyperspace
  `,
  city: `
    neon arcade lantern umbrella carousel bicycle holiday picnic campfire skyscraper elevator escalator boulevard avenue alleyway crosswalk
    streetlight bridge tunnel subway station platform railway tram ferry harbor lighthouse airport runway suitcase passport souvenir postcard
    backpack compass journey voyage roadtrip detour shortcut bakery library museum gallery theater cinema aquarium planetarium bookstore
    florist market plaza fountain rooftop balcony courtyard staircase doorway window chimney fireplace workshop studio cottage castle
    windmill campsite festival parade fireworks carnival
  `,
  play: `
    bubble bounce marble keyboard click switch button joystick skateboard trampoline balloon yo-yo pinball domino puzzle origami adventure treasure
    checkers chess backgammon jigsaw dice kite frisbee boomerang slingshot seesaw swing slide sandbox hopscotch tag hide-and-seek juggler
    acrobat somersault cartwheel handstand surfing snorkeling snowboard sledding skating basketball baseball volleyball badminton tennis
    bowling archery marathon hurdle goalkeeper touchdown homerun victory trophy medal champion puppet pillow-fight paintbrush
    crayon sketchbook sculpture pottery knitting embroidery scrapbook spinning-top
  `,
  music: `
    rhythm melody chorus encore playlist vinyl speaker synth tempo groove echo piano guitar bassline drumbeat violin cello trumpet trombone
    saxophone clarinet flute harmonica accordion ukulele banjo tambourine maracas xylophone marimba cymbal metronome orchestra symphony
    concerto sonata ballad lullaby serenade harmony octave staccato crescendo falsetto karaoke microphone headphones amplifier turntable
    cassette soundtrack remix mixtape tap-dance disco jazz blues reggae samba tango waltz
  `,
  feelings: `
    velvet smooth crispy fluffy bouncy shiny gentle electric effortless daydream weekend discovery momentum serendipity kaleidoscope sparkle
    drift cozy comfy fuzzy silky crunchy chewy creamy bubbly breezy sunny mellow tranquil peaceful serene playful cheerful curious
    brave bold bright brilliant dazzling delightful wonderful marvelous fantastic magnificent spectacular splendid gorgeous graceful
    charming whimsical magical mysterious nostalgic quiet cheeky clumsy sleepy dreamy lazy jolly merry lively radiant glowing golden
    silver scarlet crimson turquoise indigo emerald happiness laughter friendship kindness courage freedom imagination inspiration
    curiosity surprise wonder easygoing carefree unstoppable
  `,
  moves: `
    wander tumble glide whistle giggle juggle launch splash zoom flow float flutter flicker shimmer glimmer twinkle swirl twirl spin
    wiggle wobble jiggle jump hop skip sprint dash leap climb crawl stroll stretch breathe relax unwind snooze yawn whisper murmur
    hum sing dance clap snap stomp stumble bump crash pop fizz crackle sizzle simmer melt freeze sprinkle scatter gather collect
    explore discover imagine create invent build sketch doodle scribble tinker mingle celebrate chuckle cuddle tickle wink nod
  `,
  daily: `
    pillow blanket slipper sweater mitten scarf raincoat sneaker teapot kettle teaspoon chopsticks saucepan toaster refrigerator
    dishwasher laundry bathtub shampoo toothbrush towel mirror candle lamp armchair hammock bookshelf notebook pencil eraser envelope
    stamp newspaper magazine calendar alarm-clock wristwatch hourglass keychain pocket zipper shoelace breakfast lunchbox dinner
    teatime bedtime naptime birthday morning afternoon evening tomorrow yesterday homework crossword diary letter recipe leftovers
  `,
};

/** 種類ごとのお題 { 種類: [{ text }] } */
export const TOPICS_EN = parseEn(RAW);
export const WORDS_EN = Object.values(TOPICS_EN).flat();
