import WindowControls from "#components/WindowControls";
import { socials } from "#constants";
import WindowWrapper from "#hoc/WindowWrapper";

const Contact = () => (
  <>
    <div id="window-header">
      <WindowControls target="contact" />
      <h2>Contact Me</h2>
    </div>

    <div className="p-5 space-y-5">
      <img
        src={`${import.meta.env.BASE_URL}images/IMG_2486.JPG`}
        alt="Sudhanshu Dubey"
        className="w-25 rounded-full h-25 object-cover "
      />

      <h3>Let's Connect</h3>
      <p>I'm looking for applied AI and LLM engineering internships. The quickest way to reach me is email or LinkedIn.</p>

      <ul>
        {socials.map(({ id, bg, link, icon, text }) => (
          <li
            key={id}
            style={{ backgroundColor: bg }}
          >
            <a
              href={link}
              target={link.startsWith("mailto:") ? undefined : "_blank"}
              rel="noopener noreferrer"
              title={text}
            >
              <img src={icon} alt={text} className="size-5" />
              <p>{text}</p>
            </a>
          </li>
        ))}
      </ul>
    </div>
  </>
);

const ContactWindow = WindowWrapper(Contact, "contact");

export default ContactWindow;
