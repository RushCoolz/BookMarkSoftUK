import React from 'react';
import { Card, Head } from '../ui';

/** An address where people can ask about privacy. */
const CONTACT = 'support@bookmarksoft.uk';
const SOURCES: [string, string, string][] = [
  ['Forecast, air, pollen, waves and past years', 'Open-Meteo, CC BY 4.0', 'https://open-meteo.com/'],
  ['Air and pollen come from', 'Copernicus Atmosphere Monitoring Service', 'https://atmosphere.copernicus.eu/'],
  ['Town names', 'GeoNames, CC BY 4.0', 'https://www.geonames.org/'],
  ['The name of the place you are in', '© OpenStreetMap contributors', 'https://www.openstreetmap.org/copyright'],
  ['UK postcodes', 'postcodes.io, Open Government Licence', 'https://postcodes.io/'],
  ['Earthquakes', 'US Geological Survey', 'https://earthquake.usgs.gov/'],
  ['Fires, storms and volcanoes', 'NASA EONET', 'https://eonet.gsfc.nasa.gov/'],
  ['Northern lights and solar wind', 'NOAA Space Weather Prediction Center', 'https://www.swpc.noaa.gov/'],
  ['Coastlines', 'Natural Earth', 'https://www.naturalearthdata.com/'],
];

export const About = () => <>
  <Head title="Privacy and sources">No account, no ads, and your plans stay with you.</Head>
  <div className="cols about">
    <div>
      <Card title="What stays on your device"><p>Your places, your plan, your diary, your alerts, your options and the last forecasts. We never receive them. To remove them, clear the data of this website in your browser.</p></Card>
      <Card title="What is sent"><p>To get your weather, your browser asks the services on this page directly. They receive the position of the town, and like any website they can see your internet address.</p><p>If you type a town or a postcode, it goes to the service that looks it up. A town in a question is looked up the same way. The rest of the question stays here.</p></Card>
      <Card title="Your location"><p>It is only used when you tap “Use my location” and your browser asks you. It is rounded to about one kilometre before it is sent anywhere.</p></Card>
      <Card title="Who runs the servers"><p>Cloudflare delivers this website, and handles your internet address to do that. It counts visits for us, so we know how many people come, and checks that visitors are people and not robots. For that check it may set a cookie.</p>{CONTACT && <p>Questions about privacy: <a className="link" href={`mailto:${CONTACT}`}>{CONTACT}</a></p>}</Card>
    </div>
    <div>
      <Card title="Where the readings come from"><ul>{SOURCES.map(([what, who, url]) => <li key={who}><small>{what}</small><a className="link" href={url}>{who}</a></li>)}</ul></Card>
      <Card title="Good to know"><p>Clothes, best hours, drying times and stopping distances are worked out by this app from the forecast. A forecast can be wrong. For danger to life, follow the official warnings of your country, and do not use this for flying or sailing.</p></Card>
    </div>
  </div>
</>;
