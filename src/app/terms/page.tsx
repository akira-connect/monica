import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Beta Test Agreement - Monica',
  description:
    'Beta Test Agreement governing the use of Monica beta service offering.',
};

export default function TermsPage() {
  return (
    <div>
      <header className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Beta Test Agreement
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Last updated: December 22, 2026
        </p>
        <hr className="mt-6 border-border" />
      </header>

      <div className="space-y-6 text-sm leading-7 text-muted-foreground">
        <p>
          This Beta Test Agreement (&ldquo;Agreement&rdquo;) governs the
          disclosure of information by BabySea, Inc. (&ldquo;Company&rdquo;) to
          You, the User (&ldquo;Recipient&rdquo;), and Recipient&rsquo;s use of
          Company&rsquo;s beta service offering, Monica (&ldquo;Service&rdquo;).
        </p>

        <p>
          <span className="font-medium text-foreground">1.</span> Subject to the
          terms and conditions of this Agreement, Company grants Recipient a
          nonexclusive, nontransferable license to use the Company service
          (&ldquo;Service&rdquo;) for a period designated by the Company for the
          purpose of testing and evaluating the Service.
        </p>

        <p>
          <span className="font-medium text-foreground">2.</span> The Recipient
          agrees that it will at all times hold in strict confidence and not
          disclose Confidential Information (as defined below) to any third
          party except as approved in writing by the Company and will use the
          Confidential Information for no purpose other than evaluating the
          Service. The Recipient shall only permit access to Confidential
          Information to those of its employees having a need to know and who
          have signed confidentiality agreements or are otherwise bound by
          confidentiality obligations at least as restrictive as those contained
          herein. &ldquo;Confidential Information&rdquo; means all non-public
          materials and information provided or made available by Company to
          Recipient, including products and services, information regarding
          technology, know-how, processes, software programs, research,
          development, financial information and information the Company
          provides regarding third parties.
        </p>

        <div>
          <p>
            <span className="font-medium text-foreground">3.</span> The
            Recipient&rsquo;s obligations under this Agreement with respect to
            any portion of the Confidential Information shall terminate when the
            Recipient can document that: (a) it was in the public domain at the
            time it was communicated to the Recipient; (b) it entered the public
            domain subsequent to the time it was communicated to the Recipient
            through no fault of the Recipient; (c) it was in the
            Recipient&rsquo;s possession free of any obligation of confidence at
            the time it was communicated to the Recipient; (d) it was rightfully
            communicated to the Recipient free of any obligation of confidence
            subsequent to the time it was communicated to the Recipient; or (e)
            it was developed by employees or agents of the Recipient who had no
            access to any information communicated to the Recipient.
          </p>
          <p className="mt-3">
            After Recipient&rsquo;s evaluation of the Service is complete, or
            upon request of the Company, the Recipient shall promptly return to
            the Company all documents, notes and other tangible materials and
            return or certify the destruction of all electronic documents,
            notes, software, data, and other materials in electronic form
            representing the Confidential Information and all copies thereof.
          </p>
        </div>

        <p>
          <span className="font-medium text-foreground">4.</span> The Recipient
          agrees that nothing contained in this Agreement shall be construed as
          granting any ownership rights to any Confidential Information
          disclosed pursuant to this Agreement, or to any invention or any
          patent, copyright, trademark, or other intellectual property right.
          The Recipient shall not make, have made, use or sell for any purpose
          any product or other item using, incorporating or derived from any
          Confidential Information or the Service.
        </p>

        <p>
          The Recipient will not modify, reverse engineer, decompile, create
          other works from, or disassemble any software programs contained in
          the Confidential Information or the Service.
        </p>

        <div>
          <p>
            <span className="font-medium text-foreground">5.</span> This Service
            is a beta release offering and is not at the level of performance of
            a commercially available product offering. The Service may not
            operate correctly and may be substantially modified prior to first
            commercial release, or at Company&rsquo;s option may not be released
            commercially in the future.
          </p>
          <p className="mt-3 text-xs uppercase leading-6 tracking-wide">
            THE SERVICE AND DOCUMENTATION ARE PROVIDED &ldquo;AS IS&rdquo;
            WITHOUT WARRANTY OF ANY KIND, AND COMPANY AND ITS LICENSORS DISCLAIM
            ALL WARRANTIES, EXPRESS, IMPLIED, OR STATUTORY, INCLUDING WITHOUT
            LIMITATION ANY IMPLIED WARRANTIES OF TITLE, NON-INFRINGEMENT OF
            THIRD PARTY RIGHTS, MERCHANTABILITY, OR FITNESS FOR A PARTICULAR
            PURPOSE.
          </p>
          <p className="mt-3 text-xs uppercase leading-6 tracking-wide">
            NO ORAL OR WRITTEN ADVICE OR CONSULTATION GIVEN BY COMPANY, ITS
            AGENTS OR EMPLOYEES WILL IN ANY WAY GIVE RISE TO A WARRANTY.
          </p>
          <p className="mt-3 text-xs uppercase leading-6 tracking-wide">
            THE ENTIRE RISK ARISING OUT OF THE USE OR PERFORMANCE OF THE SERVICE
            REMAINS WITH RECIPIENT.
          </p>
        </div>

        <div>
          <p className="text-xs uppercase leading-6 tracking-wide">
            <span className="font-medium">6.</span> COMPANY AND ITS LICENSORS
            SHALL NOT BE LIABLE FOR LOSS OF USE, LOST PROFIT, COST OF COVER,
            LOSS OF DATA, BUSINESS INTERRUPTION, OR ANY INDIRECT, INCIDENTAL,
            CONSEQUENTIAL, PUNITIVE, SPECIAL, OR EXEMPLARY DAMAGES ARISING OUT
            OF OR RELATED TO THE SERVICE OR THIS AGREEMENT, HOWEVER CAUSED AND
            REGARDLESS OF THE FORM OF ACTION, WHETHER IN CONTRACT, TORT
            (INCLUDING NEGLIGENCE) STRICT LIABILITY, OR OTHERWISE, EVEN IF SUCH
            PARTIES HAVE BEEN ADVISED OF THE POSSIBILITY OF SUCH DAMAGES.
          </p>
          <p className="mt-3 text-xs uppercase leading-6 tracking-wide">
            IN NO EVENT WILL COMPANY&rsquo;S AGGREGATE CUMULATIVE LIABILITY FOR
            ANY CLAIMS ARISING OUT OF OR RELATED TO THIS AGREEMENT EXCEED $50.00
            OR THE AMOUNT RECIPIENT ACTUALLY PAID COMPANY UNDER THIS AGREEMENT
            (IF ANY).
          </p>
        </div>

        <div>
          <p>
            <span className="font-medium text-foreground">7.</span> The
            Recipient&rsquo;s obligations under this Agreement shall survive any
            termination of this Agreement. This Agreement shall be governed by
            and construed in accordance with the laws of California. The
            Recipient hereby agrees that breach of this Agreement will cause
            Company irreparable damage for which recovery of damages would be
            inadequate, and that the Company shall therefore be entitled to
            obtain timely injunctive relief under this Agreement, as well as
            such further relief as may be granted by a court of competent
            jurisdiction.
          </p>
          <p className="mt-3">
            The Recipient will not assign or transfer any rights or obligations
            under this Agreement without the prior written consent of the
            Company.
          </p>
        </div>

        <p>
          In Witness Whereof, the Recipient has caused this Agreement to be
          executed as of the date set forth below.
        </p>

        <div className="mt-6 space-y-4 border border-border bg-card px-5 py-6">
          <div>
            <p className="text-xs font-medium text-foreground">
              Recipient (User)
            </p>
            <div className="mt-2 border-b border-muted-foreground/30 pb-1 font-mono text-xs text-muted-foreground">
              Identified by your Google account upon sign-in
            </div>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:gap-8">
            <div className="flex-1">
              <p className="text-xs font-medium text-foreground">By</p>
              <div className="mt-2 border-b border-muted-foreground/30 pb-1 font-mono text-xs text-muted-foreground">
                Accepted by signing in to Monica
              </div>
            </div>
            <div className="flex-1">
              <p className="text-xs font-medium text-foreground">Date</p>
              <div className="mt-2 border-b border-muted-foreground/30 pb-1 font-mono text-xs text-muted-foreground">
                Date of first sign-in
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
