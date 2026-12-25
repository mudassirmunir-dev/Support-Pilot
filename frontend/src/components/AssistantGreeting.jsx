const introductions = {
  friendly: name => "Hi, I’m " + name + ".",
  formal: name => "Welcome. Your assistant is " + name + ".",
  concise: name => name,
};

export default function AssistantGreeting({ settings }) {
  const intro = introductions[settings.personality] || introductions.friendly;
  return <div className="assistant-greeting">
    <strong>{intro(settings.assistant_name || "Support")}</strong>
    <p>{settings.greeting}</p>
    {settings.hours && <p className="hint">{settings.hours}</p>}
  </div>;
}
