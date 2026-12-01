import { Link } from 'react-router-dom'
import PaginaLegal, { Lista, Seccion } from '../../components/legal/PaginaLegal'
import { RESPONSABLE } from '../../lib/legal'

/** Reglas de convivencia: reproducen el documento «Acuerdos de convivencia» que se entrega con el acuerdo de arriendo. */
export default function ReglasConvivencia() {
  return (
    <PaginaLegal titulo="Reglas de convivencia">
      <p>
        Acuerdos de convivencia para que disfrutes de un ambiente lleno de seguridad, organización y limpieza.
        Esperamos que disfrutes tu estadía y te deseamos lo mejor en esta etapa de tu vida y en adelante. La
        administración se compromete a cumplir con los beneficios y ventajas de elegir habitaciones universitarias
        Aguas Claras, mencionados en el aviso donde nos conociste.
      </p>

      <Seccion titulo="Aplicación">
        <Lista
          items={[
            'La destinación de las habitaciones universitarias es para uso exclusivamente de estudiantes universitarios y de manera temporal, por la duración del acuerdo firmado.',
            'Este documento rige a toda persona que habite o sea visitante.',
            'Su desconocimiento no podrá ser invocado con ánimo de evitar las sanciones por incumplimiento.',
          ]}
        />
      </Seccion>

      <Seccion titulo="Higiene: un espacio limpio y ordenado de forma inmediata">
        <Lista
          items={[
            'Mantener las superficies y todas las áreas que utilices despejadas y limpias de forma inmediata.',
            'Si se riega algo en el piso, la estufa o los mesones, limpiar de inmediato: el olor atrae animales.',
            'Mantener los elementos de zona común limpios y ordenados cada vez que hagas uso de ellos.',
            'En zona común, una sola caja marcada con tu mercado, cerrado. Todo elemento fuera de una caja marcada, cualquier persona de la casa lo puede donar a los recicladores.',
            'Caneca de basura: usar bolsa, no golpearla y no arrojar nada por fuera de la caneca.',
            'Sacar la basura minutos antes de que pase el camión. Desde el primer día, pon alarmas.',
            'Sacar toda la basura; no dejar envases o empaques en la nevera ni en zonas comunes.',
            'Ordenar tu ropa y la loza que hayas usado tan pronto como esté seca.',
            'Cuidar las paredes: no recargar muebles, sillas u otros, y no hacer perforaciones ni usar pegamento o adhesivos en las paredes, ni en áreas comunes ni en las habitaciones.',
            'Lo más adecuado es tener zapatos de uso exclusivo para la casa y dejarlos debajo de la escalera.',
            'Barrer las zonas comunes una vez cada 10 días: tú te registras en el calendario en los días que elijas.',
          ]}
        />
      </Seccion>

      <Seccion titulo="Conducta de los residentes">
        <Lista
          items={[
            'Espacio libre de humo de tabaco: no se permite fumar.',
            'Se espera una conducta según los más altos estándares éticos y de cortesía: respeto hacia sí mismo y hacia los demás, responsabilidad, honestidad, solidaridad, prudencia y honradez.',
            'El silencio es valioso; el respeto es un derecho y un deber. Usar audífonos siempre, con los altavoces apagados, y evitar la contaminación acústica, en especial entre las 9:00 p. m. y las 8:00 a. m. Ten presente que hay más personas en casa que merecen o quieren descansar y estudiar, también cuando cocines, abras o cierres puertas o hables por teléfono.',
            'Visitas entre las 8:00 a. m. y máximo las 8:00 p. m., sin superar nunca tres visitantes al mismo tiempo. Los residentes son responsables por las acciones de sus invitados.',
            'Reconocerás solidariamente el pago de los daños y perjuicios ocasionados por ti o por tus invitados.',
            'Se niega el ingreso de personas fumadoras, bajo efecto del alcohol o de sustancias psicoactivas, o que porten armas.',
          ]}
        />
      </Seccion>

      <Seccion titulo="Seguridad, responsabilidad y conciencia ambiental">
        <p>En esta casa disfrutas de una libertad y una armonía maravillosas, lo cual requiere también responsabilidad.</p>
        <Lista
          items={[
            'Velar por el cuidado de los recursos naturales y de los servicios públicos: informar a la administración cuando detectes una fuga de agua, apagar las luces cuando nadie las use, verificar que las llaves de gas y agua queden cerradas y dejar los electrodomésticos y cargadores desconectados.',
            'Ante cualquier situación, enviar un video al administrador y describir qué, cuándo y cómo.',
            'Verificar que siempre queden completa y correctamente cerradas las ventanas y puertas cuando no estés presente, para evitar inundaciones y deterioro de las paredes, y ventilar todos los días al estar presente.',
            'Al cocinar, usar siempre tapa y abrir puertas: el vapor empeora las condiciones de humedad, que pueden afectar la salud de las personas y la estructura de la casa. Villavicencio ya es muy húmedo.',
            'Abrir ventanas y puertas todos los días para que circule el aire, con el mismo propósito de cuidar la salud de los habitantes y las condiciones de la casa.',
            'Los elementos reciclables puedes sacarlos justo 4 horas antes de que pase el camión de la basura; verifica o pregunta a las personas que reciclan cuál es el momento más oportuno.',
            'Las pilas y los bombillos a desechar se deben dejar en el lugar destinado: son altamente contaminantes y no se deben mezclar con la basura normal.',
          ]}
        />
      </Seccion>

      <Seccion titulo="Seguridad">
        <Lista
          items={[
            'Conocer quién vive en esta casa y no abrirle a nadie: cada persona autorizada tiene su propia llave.',
            'Actuar con prudencia, es decir, detectar y evitar riesgos para la salud y la integridad, como fugas de agua o de gas (verificando que los registros y llaves estén bien cerrados) y escaleras libres de todo obstáculo.',
            'Puerta principal: verificar que quede bien cerrada y dejarla siempre con llave al salir o al entrar.',
            'Cada puerta cuenta con pasador que permite asegurarla desde adentro o con llave desde afuera.',
            'Una vez firmado el acuerdo de arrendamiento y leído y aceptado este acuerdo de convivencia, se entregan las llaves para acceder a la vivienda, a las zonas comunes y a tu habitación.',
            'Las llaves son de carácter personal e intransferible. Si quieres cambiar las guardas de tu habitación, informa y asume el costo.',
            'Eres responsable de la seguridad de tus pertenencias y de tus invitados.',
            'En caso de pérdida de llaves, es imperativo informar a la administración y asumir el valor del cambio de guardas. La administración es la única autorizada para cambiar guardas o hacer copias de llaves.',
            'Cuando se evidencie un daño, se cobrará el valor de la reparación o reposición del elemento averiado y, según la gravedad, podría iniciarse un proceso policivo.',
            'Cuando existan daños en áreas comunes y no sea posible determinar el responsable, se cobrará el valor de la reparación o reposición prorrateado entre todos los residentes. Esto promueve el sentido de pertenencia y cuidado.',
            'La administración no se hace responsable por pérdidas o daños a bienes de los residentes ocasionados por robo, inundación, extravío o eventos fortuitos.',
            'Adicional a estas normas, se informarán lineamientos de carácter administrativo una vez formalizado el contrato de arrendamiento.',
          ]}
        />
      </Seccion>

      <Seccion titulo="Aceptación">
        <p>
          La firma del acuerdo de arrendamiento implica la aceptación de estos acuerdos de convivencia. Todo se podría
          resumir en: <strong>no hagas lo que no te gustaría que te hicieran</strong>, usa el sentido común: cada acto
          positivo es un bien, por ti y para ti.
        </p>
        <p>
          Se llaman acuerdos: tu opinión y tus comentarios son valiosos. Escríbenos a{' '}
          <a href={`mailto:${RESPONSABLE.correo}`} className="text-marca-700 underline">
            {RESPONSABLE.correo}
          </a>{' '}
          o al {RESPONSABLE.telefono}.
        </p>
        <p>
          Estas reglas hacen parte del acuerdo de arrendamiento y se leen junto con las{' '}
          <Link to="/politicas" className="text-marca-700 underline">
            políticas de uso
          </Link>{' '}
          de esta plataforma. Si el acuerdo firmado dice algo distinto, prevalece el acuerdo firmado.
        </p>
      </Seccion>
    </PaginaLegal>
  )
}
