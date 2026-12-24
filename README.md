# Pixel Weather

A free, community-built weather widget for Scriptable on iPhone and iPad. A pixel-art Alpine lake changes with the weather and the time of day.

Choose a **Medium** landscape widget with a large date, current temperature and forecast, or a **Large** square widget with local weather and a stepped hourly temperature chart.

## Artwork

### Medium — panoramic

![Nine panoramic weather scenes](assets/medium-atlas.png)

### Large — square

![Nine square weather scenes](assets/large-atlas.png)

Each sheet contains nine matching scenes: sunny, cloudy, clear night, cloudy night, rain, night rain, snow, fog and thunderstorms. The scripts automatically select the appropriate scene from the model weather code and day/night flag.

## Installation

1. Install [Scriptable](https://apps.apple.com/app/scriptable/id1405459188) on your iPhone or iPad.
2. Save the original, uncropped artwork corresponding to your widget into Photos:
   - [Medium atlas](assets/medium-atlas.png)
   - [Large atlas](assets/large-atlas.png)
3. In Scriptable, create a new script and paste the complete code from [PixelWeather-medium.js](PixelWeather-medium.js) or [PixelWeather-large.js](PixelWeather-large.js).
4. Run the script **manually once** and grant location access when prompted. Select the corresponding artwork sheet from Photos. The script splits and saves the nine scenes locally.
5. Add a Scriptable widget to your Home Screen, choose the matching Medium or Large size and select the script.

The two widget sizes can coexist. Each uses its own artwork cache. You only need to import each artwork sheet once.

## How it works

- Local forecast data from Météo-France AROME / ARPEGE models via the dedicated [Open-Meteo API](https://open-meteo.com/en/docs/meteofrance-api).
- Automatic location (approximately 1 km accuracy), with the last known location cached for up to six hours. No home location is hard-coded. An optional fallback can be configured at the top of each script.
- Automatic forecast timezone and Celsius temperatures.
- Local forecast cache for the same coordinates if the network is unavailable.
- The script requests a refresh every 30 minutes. iOS/iPadOS determines actual widget refresh timing.
- The artwork is pre-split in-app, not inside the widget, to avoid unnecessary image downscaling. Rendered with a 3× canvas for Retina displays.
- No API key, account, AI service or personal server is required.

## Privacy and data

The device's approximate, rounded coordinates are sent to Open-Meteo to request forecasts; location and forecast cache files remain in Scriptable's local storage. The large widget attempts OS reverse geocoding to resolve the place name. This is a local widget, not a hosted service, and the repository contains no user location or API credentials.

Weather data is model-based forecast data, not official warning information. For safety-critical or outdoor decisions consult your local official weather service.

Weather data: [Météo-France model data via Open-Meteo](https://open-meteo.com/en/docs/meteofrance-api), [Open-Meteo terms and data attribution](https://open-meteo.com/en/terms). The free API is intended for non-commercial use; commercial users should consult the provider's terms. Tapping the widget opens the provider's API page.

## Contributions

Ideas, bug reports, improvements, additional languages and new original weather artwork are welcome. Use GitHub Issues to report problems or submit a pull request.

When contributing artwork, keep the 3×3 row-major order, equal tile dimensions, and no embedded text. The medium atlas should have an overall ratio close to 2.12:1, and the large atlas should be square.

Please include your iOS/iPadOS and Scriptable versions, widget size, and a description of the problem. Remove private location or other personal data from screenshots and logs.

## Project status

The original medium and large widget layouts have been tested on iPhone. The community version uses automatic location without a hard-coded home coordinate. This public-ready revision has been syntax-checked, but its GPS fallback and all weather states still need community device testing.

Artwork was generated with AI for this project. The scripts and images are intended for community use; see LICENSE for licensing details.
