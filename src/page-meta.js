import baseHandler from './page.js';
import {trackingSource} from './tracking.js';

const MARKETING={metaPixelId:'1114950737910507',gaId:'G-GWDREPDPJC',clarityId:'ygx63c3vf8'};

function enhanceCsp(value) {
  if(typeof value!=='string')return value;
  return value
    .replace("img-src 'self' data: https://www.facebook.com", "img-src 'self' data: https://www.facebook.com https://*.clarity.ms https://c.bing.com")
    .replace("default-src 'self'", "default-src 'self' https://*.clarity.ms https://c.bing.com")
    .replace("script-src 'self' 'unsafe-inline'", "script-src 'self' 'unsafe-inline' https://connect.facebook.net https://www.googletagmanager.com https://www.clarity.ms https://*.clarity.ms")
    .replace("connect-src 'self'", "connect-src 'self' https://www.facebook.com https://graph.facebook.com https://connect.facebook.net https://www.googletagmanager.com https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://*.google-analytics.com https://www.clarity.ms https://*.clarity.ms https://c.bing.com");
}

function injectAnalytics(html) {
  if(!html||html.includes('id="azarbio-analytics-suite"'))return html;
  const analytics='<script id="azarbio-analytics-suite">('+trackingSource+')('+JSON.stringify(MARKETING)+');</script>';
  const noscript='<noscript><img height="1" width="1" style="display:none" alt="" src="https://www.facebook.com/tr?id='+MARKETING.metaPixelId+'&ev=PageView&noscript=1"></noscript>';
  return html.replace('</head>',analytics+'\n</head>').replace('</body>',noscript+'\n</body>');
}

export default function handler(req,res,catalog) {
  const setHeader=res.setHeader.bind(res);
  res.setHeader=(name,value)=>setHeader(name,String(name).toLowerCase()==='content-security-policy'?enhanceCsp(value):value);
  const end=res.end.bind(res);
  res.end=(body,...args)=>end(req.method==='GET'&&typeof body==='string'?injectAnalytics(body):body,...args);
  return baseHandler(req,res,catalog);
}
