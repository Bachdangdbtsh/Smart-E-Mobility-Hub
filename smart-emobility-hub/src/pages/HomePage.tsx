import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useAuth } from "../store/authContext";

const galleryImages = [
  {
    src: "/mobiebike.jpg",
    title: "Smart E - Mobility Hub",
    alt: "Người dùng xe đạp chia sẻ tại trạm",
  },
  {
    src: "/base64-177357155125875677431-17736363531991931562108.jpeg",
    title: "Người dùng hài lòng với chất lượng xe điện",
    alt: "Người dùng xe điện trong khuôn viên",
  },
  {
    src: "/z76265589770556ea457396b97cb52bed37e3953c70abf-1773905180555337002561.jpg",
    title: "Di chuyển cùng xe điện",
    alt: "Sinh viên sử dụng xe điện chia sẻ",
  },
  {
    src: "/1-tram-sac-16959629007291552956766.jpg",
    title: "Trạm sạc điện",
    alt: "Dãy trụ sạc xe điện",
  },
  {
    src: "/edit-edit-toan-canh-lang-dai-hoc-tphcm-17843880552772137654224.webp",
    title: "Toàn cảnh Khu đô thị ĐHQG-HCM",
    alt: "Toàn cảnh khu đô thị ĐHQG-HCM",
  },
] as const;

export default function HomePage() {
  const { session } = useAuth();
  const [activeImage, setActiveImage] = useState(0);
  const [galleryPaused, setGalleryPaused] = useState(false);
  let startPath = "/login";
  if (session) {
    startPath = session.role === "OPERATOR" ? "/operator" : "/hubs";
  }
  useEffect(() => {
    if (galleryPaused) return;
    const timer = window.setInterval(
      () => setActiveImage((index) => (index + 1) % galleryImages.length),
      4000,
    );
    return () => window.clearInterval(timer);
  }, [activeImage, galleryPaused]);

  return (
    <>
      <section className="home-intro">
        <span className="eyebrow">SMART E-MOBILITY HUB / KHU ĐÔ THỊ ĐHQG-HCM</span>
        <h1>
          Di chuyển xanh
          <br />
          vì một môi trường xanh.
        </h1>
        <p>
          Khám phá nền tảng kết nối phương tiện điện, điểm đỗ và trạm sạc trong
          khu đô thị ĐHQG-HCM.
        </p>
        <Link className="button" to={startPath}>
          Bắt đầu trải nghiệm <ArrowRight size={17} />
        </Link>
      </section>
      <section
        className="home-gallery"
        aria-label="Hình ảnh di chuyển xanh tại campus"
      >
        <div className="gallery-heading">
          <div>
            <span className="eyebrow">KHÔNG GIAN DI CHUYỂN XANH</span>
            <h2>Hãy trải nghiệm Smart E - Mobility Hub ngay!</h2>
          </div>
          <span>
            {String(activeImage + 1).padStart(2, "0")} /{" "}
            {String(galleryImages.length).padStart(2, "0")}
          </span>
        </div>
        <div
          className="gallery-track"
          onMouseEnter={() => setGalleryPaused(true)}
          onMouseLeave={() => setGalleryPaused(false)}
          onFocusCapture={() => setGalleryPaused(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget))
              setGalleryPaused(false);
          }}
        >
          {galleryImages.map((photo, index) => (
            <figure
              className={`gallery-photo${activeImage === index ? " is-active" : ""}`}
              key={photo.src}
            >
              <button
                type="button"
                aria-label={`Xem ảnh ${index + 1}: ${photo.title}`}
                aria-pressed={activeImage === index}
                onClick={() => setActiveImage(index)}
              >
                <img src={photo.src} alt={photo.alt} />
                <span className="gallery-caption">
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <strong>{photo.title}</strong>
                </span>
              </button>
            </figure>
          ))}
        </div>
      </section>
    </>
  );
}
