import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

const galleryImages = [
  {
    src: "/mobiebike.jpg",
    title: "MobieBike",
    alt: "Người dùng xe đạp chia sẻ tại trạm",
  },
  {
    src: "/base64-177357155125875677431-17736363531991931562108.jpeg",
    title: "Xe điện chia sẻ",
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
    title: "Toàn cảnh ĐHQG-HCM",
    alt: "Toàn cảnh khu đô thị ĐHQG-HCM",
  },
] as const;

export default function HomePage() {
  const [activeImage, setActiveImage] = useState(0);
  const [galleryPaused, setGalleryPaused] = useState(false);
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
        <span className="eyebrow">SMART E-MOBILITY HUB / CAMPUS ĐHQG-HCM</span>
        <h1>
          Di chuyển thông minh
          <br />
          cho một campus xanh.
        </h1>
        <p>
          Khám phá nền tảng kết nối phương tiện điện, điểm đỗ và trạm sạc trong
          khu đô thị ĐHQG-HCM.
        </p>
        <Link className="button" to="/login">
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
            <h2>Campus trong chuyển động</h2>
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
