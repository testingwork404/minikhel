export default function StructuredData({data}: {data: Record<string, unknown>}) {
  // Keep JSON text inside this script element even if a value contains markup.
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:json}}/>;
}
