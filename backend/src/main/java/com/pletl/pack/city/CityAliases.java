package com.pletl.pack.city;

import com.pletl.pack.common.TextNormalizer;

import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Names of the same city in English, Romanian and German (plus a few common local spellings).
 * Typing any of them finds a route city stored under any other, e.g. "Munich" finds "München".
 * To add a city, add one line to {@link #GROUPS}. Accents and capitals do not matter here.
 */
public final class CityAliases {

    private static final List<List<String>> GROUPS = List.of(
            // Germany
            List.of("München", "Munich", "Muenchen", "Monaco di Baviera"),
            List.of("Köln", "Cologne", "Koeln", "Colonia"),
            List.of("Nürnberg", "Nuremberg", "Nuernberg"),
            List.of("Frankfurt am Main", "Frankfurt"),
            List.of("Hannover", "Hanover"),
            List.of("Braunschweig", "Brunswick"),
            List.of("Düsseldorf", "Duesseldorf"),
            List.of("Regensburg", "Ratisbona"),
            List.of("Berlin"),
            List.of("Hamburg"),
            // Austria, Switzerland
            List.of("Wien", "Vienna", "Viena"),
            List.of("Zürich", "Zurich", "Zuerich"),
            List.of("Genève", "Geneva", "Genf"),
            // Romania and Moldova
            List.of("București", "Bucharest", "Bukarest", "Bucuresti"),
            List.of("Iași", "Iasi", "Jassy"),
            List.of("Cluj-Napoca", "Cluj", "Klausenburg", "Kolozsvár"),
            List.of("Sibiu", "Hermannstadt", "Nagyszeben"),
            List.of("Brașov", "Brasov", "Kronstadt", "Brassó"),
            List.of("Timișoara", "Timisoara", "Temeswar", "Temesvár"),
            List.of("Oradea", "Großwardein", "Nagyvárad"),
            List.of("Târgu Mureș", "Targu Mures", "Neumarkt am Mieresch", "Marosvásárhely"),
            List.of("Constanța", "Constanta", "Konstanza"),
            List.of("Bistrița", "Bistritz"),
            List.of("Sighișoara", "Schäßburg"),
            List.of("Alba Iulia", "Karlsburg", "Weißenburg"),
            List.of("Mediaș", "Mediasch"),
            List.of("Satu Mare", "Sathmar"),
            List.of("Suceava", "Suczawa"),
            List.of("Chișinău", "Chisinau", "Kischinau", "Kishinev"),
            // Elsewhere in Europe
            List.of("Budapest", "Budapesta"),
            List.of("Praha", "Prague", "Prag", "Praga"),
            List.of("Warszawa", "Warsaw", "Warschau", "Varșovia"),
            List.of("Beograd", "Belgrade", "Belgrad"),
            List.of("Sofia", "Sofija"),
            List.of("Athína", "Athens", "Athen", "Atena"),
            List.of("Roma", "Rome", "Rom"),
            List.of("Milano", "Milan", "Mailand"),
            List.of("Venezia", "Venice", "Venedig", "Veneția"),
            List.of("Firenze", "Florence", "Florenz", "Florența"),
            List.of("Napoli", "Naples", "Neapel"),
            List.of("Torino", "Turin"),
            List.of("Bruxelles", "Brussels", "Brüssel", "Brussel"),
            List.of("København", "Copenhagen", "Kopenhagen", "Copenhaga"),
            List.of("Lisboa", "Lisbon", "Lissabon", "Lisabona"),
            List.of("London", "Londra"),
            List.of("Paris"),
            List.of("Madrid"),
            List.of("Barcelona")
    );

    /** normalized name -> every normalized name of the same city */
    private static final Map<String, Set<String>> VARIANTS = new HashMap<>();

    static {
        for (List<String> group : GROUPS) {
            Set<String> normalized = new LinkedHashSet<>();
            group.forEach(name -> normalized.add(TextNormalizer.normalize(name)));
            normalized.forEach(name -> VARIANTS.merge(name, normalized, (a, b) -> {
                Set<String> both = new LinkedHashSet<>(a);
                both.addAll(b);
                return both;
            }));
        }
    }

    private CityAliases() {
    }

    /** All known normalized names for a city, always including its own normalized name. */
    public static Set<String> variantsOf(String cityName) {
        String own = TextNormalizer.normalize(cityName);
        Set<String> result = new LinkedHashSet<>();
        result.add(own);
        result.addAll(VARIANTS.getOrDefault(own, Set.of()));
        return result;
    }
}
