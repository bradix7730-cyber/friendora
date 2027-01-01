// Starter notes shipped with Friendora. Teachers should check them before classroom use.
// They are read-only and do not use the database.
export const SEED_NOTES = [
  // Elementary
  { id: 'seed-el-math', level: 'Elementary', category: 'Math', title: 'Addition and Subtraction', description: 'Basic facts and how to check answers.',
    body: 'Addition combines numbers to find a total. Subtraction finds the difference, or what is left. Example: 8 + 5 = 13, and 13 - 5 = 8. To check an answer, do the opposite operation.' },
  { id: 'seed-el-english', level: 'Elementary', category: 'English', title: 'Nouns and Pronouns', description: 'Naming words and the words that replace them.',
    body: 'A noun names a person, place, thing, or idea, such as Maria, school, book, or kindness. A pronoun takes the place of a noun, such as she, it, or they. Example: Maria reads a book. She likes it.' },
  { id: 'seed-el-science', level: 'Elementary', category: 'Science', title: 'Living and Non-living Things', description: 'How to tell the difference.',
    body: 'Living things grow, need food and water, and produce young, such as plants, animals, and people. Non-living things do not grow or reproduce, such as rocks, water, and chairs. Water is non-living, but it is needed by living things.' },
  { id: 'seed-el-history', level: 'Elementary', category: 'History', title: 'Ang mga Bayani ng Pilipinas', description: 'Mga pangunahing bayani at ang kanilang ambag.',
    body: 'Si Jose Rizal ay ang pambansang bayani ng Pilipinas. Sumulat siya ng mga nobelang Noli Me Tangere at El Filibusterismo. Si Andres Bonifacio ang nagtatag at namuno sa Katipunan.' },
  { id: 'seed-el-filipino', level: 'Elementary', category: 'Filipino', title: 'Pang-uri', description: 'Mga salitang naglalarawan.',
    body: 'Ang pang-uri ay naglalarawan sa pangngalan. Halimbawa: magandang bata, malaking bahay, masarap na pagkain. Ginagamit ang na kapag may kasunod na pangngalan pagkatapos ng pang-uri.' },

  // High School
  { id: 'seed-hs-math', level: 'High School', category: 'Math', title: 'Linear Equations in One Variable', description: 'Solving equations step by step.',
    body: 'A linear equation has a variable with power 1. Solve it by isolating the variable. Example: 2x + 3 = 11, so 2x = 8, and x = 4. Check by substituting: 2(4) + 3 = 11.' },
  { id: 'seed-hs-english', level: 'High School', category: 'English', title: 'Paragraph Structure', description: 'Topic, supporting details, and conclusion.',
    body: 'A well-built paragraph has a topic sentence, supporting details, and a concluding sentence. Use transitions such as first, next, and finally to connect ideas. Each detail should support the topic sentence.' },
  { id: 'seed-hs-science', level: 'High School', category: 'Science', title: 'The Cell Theory', description: 'The basic ideas about cells.',
    body: 'All living things are made of cells. The cell is the basic unit of life. All cells come from existing cells. Plant cells have cell walls and chloroplasts, but animal cells do not.' },
  { id: 'seed-hs-history', level: 'High School', category: 'History', title: 'The Philippine Revolution of 1896', description: 'The Katipunan and the declaration of independence.',
    body: 'The Katipunan, led by Andres Bonifacio, started the revolution against Spain in August 1896. On June 12, 1898, Emilio Aguinaldo declared Philippine independence in Kawit, Cavite.' },
  { id: 'seed-hs-filipino', level: 'High School', category: 'Filipino', title: 'Mga Tayutay', description: 'Mga pamamaraan ng pagpapahayag sa tula.',
    body: 'Ang tayutay ay paraan ng paggamit ng salita para magkaroon ng mas malalim na kahulugan. Ang metapora ay direktang paghahambing. Ang simile ay paghahambing gamit ang parang o tulad ng. Ang personipikasyon ay pagbibigay ng katangian ng tao sa hindi tao.' },

  // College
  { id: 'seed-col-math', level: 'College', category: 'Math', title: 'Basic Rules of Derivatives', description: 'Power and sum rules.',
    body: 'The power rule says that the derivative of x to the n is n times x to the (n - 1). The sum rule says the derivative of a sum is the sum of the derivatives. Example: the derivative of 3x squared plus 5x is 6x + 5.' },
  { id: 'seed-col-english', level: 'College', category: 'English', title: 'Academic Writing', description: 'Thesis, evidence, and citations.',
    body: 'Academic writing states a clear thesis, supports each claim with evidence, and cites its sources. Avoid informal language and unsupported opinions. Organize the paper so each section has one main purpose.' },
  { id: 'seed-col-science', level: 'College', category: 'Science', title: 'Photosynthesis', description: 'The light and dark reactions.',
    body: 'Photosynthesis converts light energy into chemical energy: 6CO2 + 6H2O + light gives C6H12O6 + 6O2. It takes place in chloroplasts, in the light reactions and the Calvin cycle.' },
  { id: 'seed-col-history', level: 'College', category: 'History', title: 'The American Colonial Period, 1898 to 1946', description: 'From the Treaty of Paris to independence.',
    body: 'The Treaty of Paris in 1898 transferred the Philippines from Spain to the United States. The Commonwealth was established in 1935. The Philippines became independent on July 4, 1946.' },
  { id: 'seed-col-filipino', level: 'College', category: 'Filipino', title: 'Sanaysay at Pananaliksik', description: 'Mga katangian ng sanaysay at ng pananaliksik.',
    body: 'Ang sanaysay ay maikling akda na naglalahad ng sariling pananaw. Ang pananaliksik ay sistematikong paghahanap ng impormasyon. Gumamit ng sapat at maaasahang sanggunian, at banggitin ang pinagmulan.' },
];
