import { socials } from "#constants";
import MobileWindowWrapper from "#hoc/MobileWindowWrapper";
import MobileWindowHeader from "#components/mobile/WindowHeader";

const MobileContactContent = () => {
  return (
    <>
      <MobileWindowHeader windowKey="contact" title="Contact" />

      <div className="content">
        <img
          src={`${import.meta.env.BASE_URL}images/IMG_2486.JPG`}
          alt="Sudhanshu Dubey"
          className="size-20 rounded-full object-cover"
        />

        <h3>Let's Connect</h3>
        <p>I'm looking for applied AI and LLM engineering internships. The quickest way to reach me is email or LinkedIn.</p>

        <ul>
          {socials.map(({ id, bg, link, icon, text }) => (
            <li key={id} style={{ backgroundColor: bg }}>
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
};

const MobileContact = MobileWindowWrapper(MobileContactContent, "contact");

export default MobileContact;
