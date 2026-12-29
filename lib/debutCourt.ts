import type { CustomRole, Invite } from "./wedding";

// PLACEHOLDER ENTOURAGE: every name below except the mother's is made up, to show how the section looks.
// The "Invites" tab of the Google Sheet wins as soon as it has anyone in it; this list is only the fallback.

/** The debut's roles, in the order they are shown. `ask` is the role text typed on each invite. */
export const debutRoles: CustomRole[] = [
  { label: "Parents", ask: "Parent of the Debutante" },
  { label: "Siblings", ask: "Sibling of the Debutante" },
  { label: "18 Kings’ Tridents", ask: "one of my 18 Kings’ Tridents", note: "Roses" },
  { label: "18 Sirens’ Lights", ask: "one of my 18 Sirens’ Lights", note: "Candles" },
  { label: "18 Abyss Treasures", ask: "one of my 18 Abyss Treasures" },
  { label: "18 Venom Drops", ask: "one of my 18 Venom Drops", note: "Shots" },
  { label: "18 Blue Sea Gems", ask: "one of my 18 Blue Sea Gems", note: "Blue Bills" },
];

const as = (role: string, names: string[]): Invite[] => names.map((name) => ({ name, nickname: "", role, status: "approved" }));

export const debutInvites: Invite[] = [
  ...as("Parent of the Debutante", ["Princess B. Marie Diesto", "Daniel Diesto"]),
  ...as("Sibling of the Debutante", ["Sophia Marie Diesto", "Nathan James Diesto"]),
  ...as("one of my 18 Kings’ Tridents", [
    "Miguel Alonzo", "Rafael Montinola", "Joaquin Lacson", "Gabriel Yulo", "Andres Gamboa", "Paolo Javellana",
    "Marco Villareal", "Luis Golez", "Enzo Ledesma", "Carlos Benedicto", "Nathaniel Cuenca", "Adrian Lizares",
    "Santiago Ramos", "Elijah Gonzaga", "Julian Torres", "Dominic Salazar", "Mateo Aguilar", "Ralph Diesto",
  ]),
  ...as("one of my 18 Sirens’ Lights", [
    "Isabella Alonzo", "Sofia Montinola", "Andrea Lacson", "Bianca Yulo", "Camille Gamboa", "Danica Javellana",
    "Elise Villareal", "Francesca Golez", "Gianna Ledesma", "Hannah Benedicto", "Iris Cuenca", "Janelle Lizares",
    "Kyla Ramos", "Louise Gonzaga", "Mikaela Torres", "Nicole Salazar", "Patricia Aguilar", "Trisha Diesto",
  ]),
  ...as("one of my 18 Abyss Treasures", [
    "Angela Ferrer", "Beatriz Navarro", "Clarisse Ocampo", "Diana Pineda", "Erica Quezon", "Faith Robles",
    "Grace Santillan", "Hazel Tupas", "Ivy Uy", "Jasmine Valdez", "Katrina Yap", "Lara Zamora",
    "Monica Abad", "Nina Belmonte", "Olivia Castro", "Pauline Dizon", "Queenie Espino", "Rhea Flores",
  ]),
  ...as("one of my 18 Venom Drops", [
    "Aaron Ferrer", "Bryan Navarro", "Christian Ocampo", "Daniel Pineda", "Emman Robles", "Francis Santillan",
    "Gino Tupas", "Harvey Uy", "Ian Valdez", "Jerome Yap", "Kenneth Zamora", "Leo Abad",
    "Alyssa Belmonte", "Bea Castro", "Carla Dizon", "Denise Espino", "Ella Flores", "Fiona Garcia",
  ]),
  ...as("one of my 18 Blue Sea Gems", [
    "Roberto Alonzo", "Teresita Alonzo", "Eduardo Montinola", "Carmela Montinola", "Fernando Lacson", "Rosario Lacson",
    "Antonio Yulo", "Lourdes Yulo", "Ricardo Gamboa", "Corazon Gamboa", "Manuel Javellana", "Milagros Javellana",
    "Ernesto Villareal", "Remedios Villareal", "Alfredo Golez", "Imelda Golez", "Vicente Ledesma", "Gloria Ledesma",
  ]),
];
